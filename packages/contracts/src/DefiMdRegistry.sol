// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title DefiMdRegistry
/// @notice On-chain registry for all DeFi.md protocol deployments.
/// @dev Stores spec hashes, vault addresses, and deployer info for every `npx defi.md` deploy.
contract DefiMdRegistry {

    // ── Events ────────────────────────────────────────────────────────────

    event Registered(
        address indexed deployer,
        address indexed vaultAddress,
        bytes32 indexed specHash,
        string chain,
        uint256 timestamp
    );

    event Deactivated(bytes32 indexed specHash, address indexed by);
    event Favorited(address indexed user, bytes32 indexed specHash);
    event Unfavorited(address indexed user, bytes32 indexed specHash);

    // ── Data Structures ───────────────────────────────────────────────────

    struct Deployment {
        address deployer;
        address vaultAddress;
        bytes32 specHash;     // keccak256 of the .md file content
        string  specUri;      // IPFS CID or URL of the .md file
        string  projectName;
        string  chain;
        uint256 deployedAt;
        bool    active;
    }

    // ── State ─────────────────────────────────────────────────────────────

    /// specHash => Deployment
    mapping(bytes32 => Deployment) public deployments;

    /// deployer => list of specHashes
    mapping(address => bytes32[]) public userDeployments;

    /// user => set of favorited specHashes
    mapping(address => bytes32[]) private _favorites;
    mapping(address => mapping(bytes32 => bool)) private _isFavorited;

    /// Total count of registered deployments
    uint256 public totalDeployments;

    // ── Write Functions ───────────────────────────────────────────────────

    /// @notice Register a new protocol deployment
    /// @param specHash keccak256 hash of the .md file content
    /// @param specUri  IPFS URI or URL where the .md file is stored
    /// @param projectName Human-readable project name from the spec
    /// @param vaultAddress Deployed vault contract address
    /// @param chain Chain name string (e.g., "celo", "base", "solana")
    function register(
        bytes32 specHash,
        string calldata specUri,
        string calldata projectName,
        address vaultAddress,
        string calldata chain
    ) external {
        require(vaultAddress != address(0), "DefiMdRegistry: zero vault address");
        require(specHash != bytes32(0), "DefiMdRegistry: zero spec hash");
        require(deployments[specHash].deployedAt == 0, "DefiMdRegistry: spec already registered");

        deployments[specHash] = Deployment({
            deployer:     msg.sender,
            vaultAddress: vaultAddress,
            specHash:     specHash,
            specUri:      specUri,
            projectName:  projectName,
            chain:        chain,
            deployedAt:   block.timestamp,
            active:       true
        });

        userDeployments[msg.sender].push(specHash);
        totalDeployments++;

        emit Registered(msg.sender, vaultAddress, specHash, chain, block.timestamp);
    }

    /// @notice Deactivate a deployment (deployer only)
    function deactivate(bytes32 specHash) external {
        Deployment storage dep = deployments[specHash];
        require(dep.deployer == msg.sender, "DefiMdRegistry: not deployer");
        require(dep.active, "DefiMdRegistry: already inactive");
        dep.active = false;
        emit Deactivated(specHash, msg.sender);
    }

    /// @notice Reactivate a previously deactivated deployment
    function reactivate(bytes32 specHash) external {
        Deployment storage dep = deployments[specHash];
        require(dep.deployer == msg.sender, "DefiMdRegistry: not deployer");
        dep.active = true;
    }

    /// @notice Add a deployment to favorites
    function favorite(bytes32 specHash) external {
        require(deployments[specHash].deployedAt > 0, "DefiMdRegistry: deployment not found");
        require(!_isFavorited[msg.sender][specHash], "DefiMdRegistry: already favorited");
        _favorites[msg.sender].push(specHash);
        _isFavorited[msg.sender][specHash] = true;
        emit Favorited(msg.sender, specHash);
    }

    /// @notice Remove a deployment from favorites
    function unfavorite(bytes32 specHash) external {
        require(_isFavorited[msg.sender][specHash], "DefiMdRegistry: not favorited");
        _isFavorited[msg.sender][specHash] = false;
        // Remove from array
        bytes32[] storage favs = _favorites[msg.sender];
        for (uint i = 0; i < favs.length; i++) {
            if (favs[i] == specHash) {
                favs[i] = favs[favs.length - 1];
                favs.pop();
                break;
            }
        }
        emit Unfavorited(msg.sender, specHash);
    }

    // ── View Functions ────────────────────────────────────────────────────

    /// @notice Get all deployments by a user
    function getDeployments(address user) external view returns (bytes32[] memory) {
        return userDeployments[user];
    }

    /// @notice Get full deployment detail by spec hash
    function getDeployment(bytes32 specHash) external view returns (Deployment memory) {
        return deployments[specHash];
    }

    /// @notice Get all favorited spec hashes for a user
    function getFavorites(address user) external view returns (bytes32[] memory) {
        return _favorites[user];
    }

    /// @notice Check if a user has favorited a deployment
    function isFavorited(address user, bytes32 specHash) external view returns (bool) {
        return _isFavorited[user][specHash];
    }

    /// @notice Get count of deployments for a user
    function deploymentCount(address user) external view returns (uint256) {
        return userDeployments[user].length;
    }
}
