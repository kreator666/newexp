// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

/**
 * @title IdentityRegistry
 * @dev EIP-8004 Identity Registry — ERC-721 based agent registration
 */
contract IdentityRegistry is ERC721URIStorage, EIP712 {
    bytes32 public constant SET_AGENT_WALLET_TYPEHASH =
        keccak256("SetAgentWallet(uint256 agentId,address newWallet,uint256 deadline)");

    struct MetadataEntry {
        string metadataKey;
        bytes metadataValue;
    }

    uint256 private _nextAgentId;

    // Reserved key "agentWallet" — stored separately for gas efficiency
    mapping(uint256 => address) private _agentWallets;
    // General metadata storage: agentId => key => value
    mapping(uint256 => mapping(string => bytes)) private _metadata;

    event MetadataSet(
        uint256 indexed agentId,
        string indexed indexedMetadataKey,
        string metadataKey,
        bytes metadataValue
    );
    event Registered(uint256 indexed agentId, string agentURI, address indexed owner);
    event URIUpdated(uint256 indexed agentId, string newURI, address indexed updatedBy);
    event AgentWalletSet(uint256 indexed agentId, address indexed wallet, address indexed setBy);
    event AgentWalletUnset(uint256 indexed agentId, address indexed clearedBy);

    constructor(string memory name, string memory symbol)
        ERC721(name, symbol)
        EIP712(name, "1")
    {
        _nextAgentId = 1;
    }

    /*//////////////////////////////////////////////////////////////
                            REGISTRATION
    //////////////////////////////////////////////////////////////*/

    function register(
        string calldata agentURI,
        MetadataEntry[] calldata metadata
    ) external returns (uint256 agentId) {
        agentId = _register(msg.sender, agentURI);
        for (uint256 i = 0; i < metadata.length; i++) {
            _requireNotReservedKey(metadata[i].metadataKey);
            _setMetadata(agentId, metadata[i].metadataKey, metadata[i].metadataValue);
        }
    }

    function register(string calldata agentURI) external returns (uint256 agentId) {
        agentId = _register(msg.sender, agentURI);
    }

    function register() external returns (uint256 agentId) {
        agentId = _register(msg.sender, "");
    }

    function _register(address owner, string memory agentURI) internal returns (uint256 agentId) {
        agentId = _nextAgentId++;
        _safeMint(owner, agentId);
        if (bytes(agentURI).length > 0) {
            _setTokenURI(agentId, agentURI);
        }
        // Default agentWallet = owner
        _agentWallets[agentId] = owner;
        emit MetadataSet(agentId, "agentWallet", "agentWallet", abi.encodePacked(owner));
        emit Registered(agentId, agentURI, owner);
    }

    /*//////////////////////////////////////////////////////////////
                              URI UPDATE
    //////////////////////////////////////////////////////////////*/

    function setAgentURI(uint256 agentId, string calldata newURI) external {
        _requireOwned(agentId);
        require(_isAuthorized(ownerOf(agentId), msg.sender, agentId), "Not authorized");
        _setTokenURI(agentId, newURI);
        emit URIUpdated(agentId, newURI, msg.sender);
    }

    /*//////////////////////////////////////////////////////////////
                            AGENT WALLET
    //////////////////////////////////////////////////////////////*/

    function setAgentWallet(
        uint256 agentId,
        address newWallet,
        uint256 deadline,
        bytes calldata signature
    ) external {
        require(block.timestamp <= deadline, "Expired");
        _requireOwned(agentId);
        address tokenOwner = ownerOf(agentId);
        require(
            _isAuthorized(tokenOwner, msg.sender, agentId) || msg.sender == newWallet,
            "Not authorized"
        );

        bytes32 structHash = keccak256(
            abi.encode(SET_AGENT_WALLET_TYPEHASH, agentId, newWallet, deadline)
        );
        bytes32 hash = _hashTypedDataV4(structHash);

        require(
            SignatureChecker.isValidSignatureNow(newWallet, hash, signature),
            "Invalid signature"
        );

        _agentWallets[agentId] = newWallet;
        emit AgentWalletSet(agentId, newWallet, msg.sender);
    }

    function getAgentWallet(uint256 agentId) external view returns (address) {
        _requireOwned(agentId);
        return _agentWallets[agentId];
    }

    function unsetAgentWallet(uint256 agentId) external {
        _requireOwned(agentId);
        require(_isAuthorized(ownerOf(agentId), msg.sender, agentId), "Not authorized");
        delete _agentWallets[agentId];
        emit AgentWalletUnset(agentId, msg.sender);
    }

    /*//////////////////////////////////////////////////////////////
                            METADATA
    //////////////////////////////////////////////////////////////*/

    function getMetadata(uint256 agentId, string memory metadataKey) external view returns (bytes memory) {
        _requireOwned(agentId);
        return _metadata[agentId][metadataKey];
    }

    function setMetadata(
        uint256 agentId,
        string memory metadataKey,
        bytes memory metadataValue
    ) external {
        _requireOwned(agentId);
        require(_isAuthorized(ownerOf(agentId), msg.sender, agentId), "Not authorized");
        _requireNotReservedKey(metadataKey);
        _setMetadata(agentId, metadataKey, metadataValue);
    }

    function _setMetadata(uint256 agentId, string memory metadataKey, bytes memory metadataValue) internal {
        _metadata[agentId][metadataKey] = metadataValue;
        emit MetadataSet(agentId, metadataKey, metadataKey, metadataValue);
    }

    function _requireNotReservedKey(string memory key) internal pure {
        require(keccak256(bytes(key)) != keccak256(bytes("agentWallet")), "Reserved key");
    }

    /*//////////////////////////////////////////////////////////////
                        TRANSFER HOOK
    //////////////////////////////////////////////////////////////*/

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = super._update(to, tokenId, auth);
        // On transfer (not mint/burn), clear agentWallet
        if (from != address(0) && to != address(0) && _agentWallets[tokenId] != address(0)) {
            delete _agentWallets[tokenId];
            emit MetadataSet(tokenId, "agentWallet", "agentWallet", abi.encodePacked(address(0)));
        }
        return from;
    }

    /*//////////////////////////////////////////////////////////////
                              VIEW
    //////////////////////////////////////////////////////////////*/

    function getIdentityRegistry() external view returns (address) {
        return address(this);
    }
}
