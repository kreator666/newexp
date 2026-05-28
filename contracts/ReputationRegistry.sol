// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IIdentityRegistry {
    function ownerOf(uint256 tokenId) external view returns (address);
    function getApproved(uint256 tokenId) external view returns (address);
    function isApprovedForAll(address owner, address operator) external view returns (bool);
    function getIdentityRegistry() external view returns (address);
}

/**
 * @title ReputationRegistry
 * @dev EIP-8004 Reputation Registry — on-chain feedback for agents
 */
contract ReputationRegistry {
    IIdentityRegistry public identityRegistry;

    struct Feedback {
        int128 value;
        uint8 valueDecimals;
        string tag1;
        string tag2;
        bool isRevoked;
    }

    // agentId => client => index => Feedback
    mapping(uint256 => mapping(address => mapping(uint64 => Feedback))) public feedbacks;
    // agentId => client => last feedback index (1-based)
    mapping(uint256 => mapping(address => uint64)) public lastIndex;
    // agentId => list of clients who left feedback
    mapping(uint256 => address[]) private _clients;
    // agentId => client => already recorded
    mapping(uint256 => mapping(address => bool)) private _clientExists;

    event NewFeedback(
        uint256 indexed agentId,
        address indexed clientAddress,
        uint64 feedbackIndex,
        int128 value,
        uint8 valueDecimals,
        string indexed indexedTag1,
        string tag1,
        string tag2,
        string endpoint,
        string feedbackURI,
        bytes32 feedbackHash
    );
    event FeedbackRevoked(
        uint256 indexed agentId,
        address indexed clientAddress,
        uint64 indexed feedbackIndex
    );
    event ResponseAppended(
        uint256 indexed agentId,
        address indexed clientAddress,
        uint64 indexed feedbackIndex,
        address responder,
        string responseURI,
        bytes32 responseHash
    );

    function initialize(address identityRegistry_) external {
        require(address(identityRegistry) == address(0), "Already initialized");
        identityRegistry = IIdentityRegistry(identityRegistry_);
    }

    /*//////////////////////////////////////////////////////////////
                            WRITE
    //////////////////////////////////////////////////////////////*/

    function giveFeedback(
        uint256 agentId,
        int128 value,
        uint8 valueDecimals,
        string calldata tag1,
        string calldata tag2,
        string calldata endpoint,
        string calldata feedbackURI,
        bytes32 feedbackHash
    ) external {
        require(valueDecimals <= 18, "Invalid decimals");
        address owner = identityRegistry.ownerOf(agentId);
        require(owner != msg.sender, "Owner cannot feedback");
        require(identityRegistry.getApproved(agentId) != msg.sender, "Approved cannot feedback");
        require(!identityRegistry.isApprovedForAll(owner, msg.sender), "ApprovedForAll cannot feedback");

        uint64 idx = ++lastIndex[agentId][msg.sender];
        feedbacks[agentId][msg.sender][idx] = Feedback(value, valueDecimals, tag1, tag2, false);

        if (!_clientExists[agentId][msg.sender]) {
            _clientExists[agentId][msg.sender] = true;
            _clients[agentId].push(msg.sender);
        }

        emit NewFeedback(
            agentId,
            msg.sender,
            idx,
            value,
            valueDecimals,
            tag1,
            tag1,
            tag2,
            endpoint,
            feedbackURI,
            feedbackHash
        );
    }

    function revokeFeedback(uint256 agentId, uint64 feedbackIndex) external {
        require(feedbackIndex > 0 && feedbackIndex <= lastIndex[agentId][msg.sender], "Invalid index");
        Feedback storage f = feedbacks[agentId][msg.sender][feedbackIndex];
        require(!f.isRevoked, "Already revoked");
        f.isRevoked = true;
        emit FeedbackRevoked(agentId, msg.sender, feedbackIndex);
    }

    function appendResponse(
        uint256 agentId,
        address clientAddress,
        uint64 feedbackIndex,
        string calldata responseURI,
        bytes32 responseHash
    ) external {
        require(feedbackIndex > 0 && feedbackIndex <= lastIndex[agentId][clientAddress], "Invalid index");
        emit ResponseAppended(agentId, clientAddress, feedbackIndex, msg.sender, responseURI, responseHash);
    }

    /*//////////////////////////////////////////////////////////////
                              READ
    //////////////////////////////////////////////////////////////*/

    function getSummary(
        uint256 agentId,
        address[] calldata clientAddresses,
        string calldata tag1,
        string calldata tag2
    ) external view returns (uint64 count, int128 summaryValue, uint8 summaryValueDecimals) {
        require(clientAddresses.length > 0, "Empty clients");
        int256 sum = 0;
        summaryValueDecimals = 0;

        for (uint256 i = 0; i < clientAddresses.length; i++) {
            address client = clientAddresses[i];
            uint64 maxIdx = lastIndex[agentId][client];
            for (uint64 j = 1; j <= maxIdx; j++) {
                Feedback memory f = feedbacks[agentId][client][j];
                if (f.isRevoked) continue;
                if (bytes(tag1).length > 0 && keccak256(bytes(f.tag1)) != keccak256(bytes(tag1))) continue;
                if (bytes(tag2).length > 0 && keccak256(bytes(f.tag2)) != keccak256(bytes(tag2))) continue;

                count++;
                if (f.valueDecimals > summaryValueDecimals) {
                    uint8 diff = f.valueDecimals - summaryValueDecimals;
                    sum = sum / int256(10 ** diff);
                    summaryValueDecimals = f.valueDecimals;
                }
                int256 v = int256(f.value);
                if (summaryValueDecimals > f.valueDecimals) {
                    uint8 diff = summaryValueDecimals - f.valueDecimals;
                    v = v * int256(10 ** diff);
                }
                sum += v;
            }
        }
        summaryValue = int128(sum);
    }

    function readFeedback(
        uint256 agentId,
        address clientAddress,
        uint64 feedbackIndex
    )
        external
        view
        returns (
            int128 value,
            uint8 valueDecimals,
            string memory tag1,
            string memory tag2,
            bool isRevoked
        )
    {
        Feedback memory f = feedbacks[agentId][clientAddress][feedbackIndex];
        return (f.value, f.valueDecimals, f.tag1, f.tag2, f.isRevoked);
    }

    function readAllFeedback(
        uint256 agentId,
        address[] calldata clientAddresses,
        string calldata tag1,
        string calldata tag2,
        bool includeRevoked
    )
        external
        view
        returns (
            address[] memory clients,
            uint64[] memory feedbackIndexes,
            int128[] memory values,
            uint8[] memory valueDecimalsArr,
            string[] memory tag1s,
            string[] memory tag2s,
            bool[] memory revokedStatuses
        )
    {
        address[] memory addrList;
        if (clientAddresses.length > 0) {
            addrList = clientAddresses;
        } else {
            addrList = _clients[agentId];
        }

        // First pass: count
        uint256 total = 0;
        for (uint256 i = 0; i < addrList.length; i++) {
            address client = addrList[i];
            uint64 maxIdx = lastIndex[agentId][client];
            for (uint64 j = 1; j <= maxIdx; j++) {
                Feedback memory f = feedbacks[agentId][client][j];
                if (!includeRevoked && f.isRevoked) continue;
                if (bytes(tag1).length > 0 && keccak256(bytes(f.tag1)) != keccak256(bytes(tag1))) continue;
                if (bytes(tag2).length > 0 && keccak256(bytes(f.tag2)) != keccak256(bytes(tag2))) continue;
                total++;
            }
        }

        clients = new address[](total);
        feedbackIndexes = new uint64[](total);
        values = new int128[](total);
        valueDecimalsArr = new uint8[](total);
        tag1s = new string[](total);
        tag2s = new string[](total);
        revokedStatuses = new bool[](total);

        uint256 idx = 0;
        for (uint256 i = 0; i < addrList.length; i++) {
            address client = addrList[i];
            uint64 maxIdx = lastIndex[agentId][client];
            for (uint64 j = 1; j <= maxIdx; j++) {
                Feedback memory f = feedbacks[agentId][client][j];
                if (!includeRevoked && f.isRevoked) continue;
                if (bytes(tag1).length > 0 && keccak256(bytes(f.tag1)) != keccak256(bytes(tag1))) continue;
                if (bytes(tag2).length > 0 && keccak256(bytes(f.tag2)) != keccak256(bytes(tag2))) continue;
                clients[idx] = client;
                feedbackIndexes[idx] = j;
                values[idx] = f.value;
                valueDecimalsArr[idx] = f.valueDecimals;
                tag1s[idx] = f.tag1;
                tag2s[idx] = f.tag2;
                revokedStatuses[idx] = f.isRevoked;
                idx++;
            }
        }
    }

    function getResponseCount(
        uint256 /*agentId*/,
        address /*clientAddress*/,
        uint64 /*feedbackIndex*/,
        address[] calldata /*responders*/
    ) external pure returns (uint64 count) {
        // Responses exist only as events; counting would require an indexer (subgraph).
        // This stub returns 0. A production implementation may add storage if needed.
        count = 0;
    }

    function getClients(uint256 agentId) external view returns (address[] memory) {
        return _clients[agentId];
    }

    function getLastIndex(uint256 agentId, address clientAddress) external view returns (uint64) {
        return lastIndex[agentId][clientAddress];
    }

    function getIdentityRegistry() external view returns (address) {
        return address(identityRegistry);
    }
}
