// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title HeartbeatRegistry
 * @notice A smart contract to manage periodic tasks and heartbeat schedules
 * @dev Converted from HEARTBEAT.md configuration
 */
contract HeartbeatRegistry {
    
    struct Task {
        uint256 id;
        string description;
        uint256 intervalSeconds;
        bool isActive;
        uint256 lastExecuted;
        address creator;
    }
    
    mapping(uint256 => Task) public tasks;
    mapping(address => uint256[]) public userTasks;
    uint256 public taskIdCounter;
    
    event TaskCreated(
        uint256 indexed taskId,
        string description,
        uint256 intervalSeconds,
        address creator
    );
    
    event TaskExecuted(uint256 indexed taskId, uint256 timestamp);
    event TaskDeactivated(uint256 indexed taskId);
    
    constructor() {
        // Initialize with the current weekhook task from HEARTBEAT.md
        _createTask("Convert markdown file to smart contract and deploy", 604800); // 7 days (weekly)
    }
    
    function _createTask(string memory _description, uint256 _intervalSeconds) internal returns (uint256) {
        uint256 taskId = taskIdCounter++;
        tasks[taskId] = Task({
            id: taskId,
            description: _description,
            intervalSeconds: _intervalSeconds,
            isActive: true,
            lastExecuted: 0,
            creator: msg.sender
        });
        userTasks[msg.sender].push(taskId);
        
        emit TaskCreated(taskId, _description, _intervalSeconds, msg.sender);
        return taskId;
    }
    
    function createTask(string memory _description, uint256 _intervalSeconds) external returns (uint256) {
        require(bytes(_description).length > 0, "Description required");
        require(_intervalSeconds > 0, "Interval must be positive");
        return _createTask(_description, _intervalSeconds);
    }
    
    function executeTask(uint256 _taskId) external {
        Task storage task = tasks[_taskId];
        require(task.isActive, "Task not active");
        require(block.timestamp >= task.lastExecuted + task.intervalSeconds, "Interval not met");
        
        task.lastExecuted = block.timestamp;
        
        emit TaskExecuted(_taskId, block.timestamp);
    }
    
    function deactivateTask(uint256 _taskId) external {
        Task storage task = tasks[_taskId];
        require(task.creator == msg.sender, "Not task creator");
        
        task.isActive = false;
        emit TaskDeactivated(_taskId);
    }
    
    function getTask(uint256 _taskId) external view returns (
        uint256 id,
        string memory description,
        uint256 intervalSeconds,
        bool isActive,
        uint256 lastExecuted,
        address creator
    ) {
        Task storage task = tasks[_taskId];
        return (
            task.id,
            task.description,
            task.intervalSeconds,
            task.isActive,
            task.lastExecuted,
            task.creator
        );
    }
    
    function getUserTasks(address _user) external view returns (uint256[] memory) {
        return userTasks[_user];
    }
    
    function getNextExecution(uint256 _taskId) external view returns (uint256) {
        Task storage task = tasks[_taskId];
        if (!task.isActive) return 0;
        return task.lastExecuted + task.intervalSeconds;
    }
}
