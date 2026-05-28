// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IIdentityRegistry {
    function ownerOf(uint256 tokenId) external view returns (address);
    function getApproved(uint256 tokenId) external view returns (address);
    function isApprovedForAll(address owner, address operator) external view returns (bool);
    function getIdentityRegistry() external view returns (address);
}

/**
 * @title ValidationRegistry
 * @dev EIP-8004 Validation Registry — on-chain validation requests & responses
 */
contract ValidationRegistry {
    IIdentityRegistry public identityRegistry;

    struct Validation {
        address validatorAddress;
        uint256 agentId;
        uint8 response; // 0-100 pass/fail or gradient; 255 = uninitialized
        bytes32 responseHash;
        string tag;
        uint256 lastUpdate;
    }

    mapping(bytes32 => Validation) public validations;
    mapping(uint256 => bytes32[]) private _agentValidations;
    mapping(address => bytes32[]) private _validatorRequests;

    event ValidationRequest(
        address indexed validatorAddress,
        uint256 indexed agentId,
        string requestURI,
        bytes32 indexed requestHash
    );
    event ValidationResponse(
        address indexed validatorAddress,
        uint256 indexed agentId,
        bytes32 indexed requestHash,
        uint8 response,
        string responseURI,
        bytes32 responseHash,
        string tag
    );

    function initialize(address identityRegistry_) external {
        require(address(identityRegistry) == address(0), "Already initialized");
        identityRegistry = IIdentityRegistry(identityRegistry_);
    }

    /*//////////////////////////////////////////////////////////////
                            WRITE
    //////////////////////////////////////////////////////////////*/

    function validationRequest(
        address validatorAddress,
        uint256 agentId,
        string calldata requestURI,
        bytes32 requestHash
    ) external {
        address owner = identityRegistry.ownerOf(agentId);
        require(
            owner == msg.sender ||
            identityRegistry.getApproved(agentId) == msg.sender ||
            identityRegistry.isApprovedForAll(owner, msg.sender),
            "Not authorized"
        );
        require(validations[requestHash].validatorAddress == address(0), "Request exists");

        validations[requestHash] = Validation({
            validatorAddress: validatorAddress,
            agentId: agentId,
            response: 255,
            responseHash: bytes32(0),
            tag: "",
            lastUpdate: block.timestamp
        });
        _agentValidations[agentId].push(requestHash);
        _validatorRequests[validatorAddress].push(requestHash);

        emit ValidationRequest(validatorAddress, agentId, requestURI, requestHash);
    }

    function validationResponse(
        bytes32 requestHash,
        uint8 response,
        string calldata responseURI,
        bytes32 responseHash,
        string calldata tag
    ) external {
        Validation storage v = validations[requestHash];
        require(v.validatorAddress != address(0), "Request not found");
        require(v.validatorAddress == msg.sender, "Not validator");
        require(response <= 100, "Invalid response");

        v.response = response;
        v.responseHash = responseHash;
        v.tag = tag;
        v.lastUpdate = block.timestamp;

        emit ValidationResponse(v.validatorAddress, v.agentId, requestHash, response, responseURI, responseHash, tag);
    }

    /*//////////////////////////////////////////////////////////////
                              READ
    //////////////////////////////////////////////////////////////*/

    function getValidationStatus(
        bytes32 requestHash
    )
        external
        view
        returns (
            address validatorAddress,
            uint256 agentId,
            uint8 response,
            bytes32 responseHash,
            string memory tag,
            uint256 lastUpdate
        )
    {
        Validation memory v = validations[requestHash];
        return (v.validatorAddress, v.agentId, v.response, v.responseHash, v.tag, v.lastUpdate);
    }

    function getSummary(
        uint256 agentId,
        address[] calldata validatorAddresses,
        string calldata tag
    ) external view returns (uint64 count, uint8 averageResponse) {
        uint256 total = 0;
        bytes32[] memory reqs = _agentValidations[agentId];
        for (uint256 i = 0; i < reqs.length; i++) {
            Validation memory v = validations[reqs[i]];
            if (v.response == 255) continue; // not yet responded

            if (validatorAddresses.length > 0) {
                bool found = false;
                for (uint256 j = 0; j < validatorAddresses.length; j++) {
                    if (v.validatorAddress == validatorAddresses[j]) {
                        found = true;
                        break;
                    }
                }
                if (!found) continue;
            }
            if (bytes(tag).length > 0 && keccak256(bytes(v.tag)) != keccak256(bytes(tag))) continue;

            count++;
            total += v.response;
        }
        if (count > 0) {
            averageResponse = uint8(total / count);
        }
    }

    function getAgentValidations(uint256 agentId) external view returns (bytes32[] memory) {
        return _agentValidations[agentId];
    }

    function getValidatorRequests(address validatorAddress) external view returns (bytes32[] memory) {
        return _validatorRequests[validatorAddress];
    }

    function getIdentityRegistry() external view returns (address) {
        return address(identityRegistry);
    }
}
