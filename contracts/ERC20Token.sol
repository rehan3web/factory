// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ERC20Token {
    string private _name;
    string private _symbol;
    uint8 private constant _decimals = 18;
    uint256 private _totalSupply;

    address private _owner;

    bool public burnEnabled;
    bool public mintEnabled;
    bool public ownershipTransferEnabled;
    bool public pausableEnabled;
    bool private _paused;

    mapping(address => uint256) private _balances;
    mapping(address => mapping(address => uint256)) private _allowances;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event Paused(address account);
    event Unpaused(address account);

    modifier onlyOwner() {
        require(msg.sender == _owner, "Not the contract owner");
        _;
    }

    modifier whenNotPaused() {
        if (pausableEnabled) {
            require(!_paused, "Token transfers are paused");
        }
        _;
    }

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 initialSupply_,
        address owner_,
        bool burnEnabled_,
        bool mintEnabled_,
        bool ownershipTransferEnabled_,
        bool pausableEnabled_
    ) {
        _name = name_;
        _symbol = symbol_;
        _owner = owner_;
        burnEnabled = burnEnabled_;
        mintEnabled = mintEnabled_;
        ownershipTransferEnabled = ownershipTransferEnabled_;
        pausableEnabled = pausableEnabled_;
        _paused = false;

        _totalSupply = initialSupply_ * (10 ** uint256(_decimals));
        _balances[owner_] = _totalSupply;
        emit Transfer(address(0), owner_, _totalSupply);
    }

    function name() public view returns (string memory) {
        return _name;
    }

    function symbol() public view returns (string memory) {
        return _symbol;
    }

    function decimals() public pure returns (uint8) {
        return _decimals;
    }

    function totalSupply() public view returns (uint256) {
        return _totalSupply;
    }

    function balanceOf(address account) public view returns (uint256) {
        return _balances[account];
    }

    function allowance(address owner_, address spender) public view returns (uint256) {
        return _allowances[owner_][spender];
    }

    function owner() public view returns (address) {
        return _owner;
    }

    function paused() public view returns (bool) {
        return _paused;
    }

    function transfer(address to, uint256 amount) public whenNotPaused returns (bool) {
        require(to != address(0), "Transfer to zero address");
        require(_balances[msg.sender] >= amount, "Insufficient balance");

        _balances[msg.sender] -= amount;
        _balances[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) public whenNotPaused returns (bool) {
        require(spender != address(0), "Approve to zero address");

        _allowances[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) public whenNotPaused returns (bool) {
        require(from != address(0), "Transfer from zero address");
        require(to != address(0), "Transfer to zero address");
        require(_balances[from] >= amount, "Insufficient balance");
        require(_allowances[from][msg.sender] >= amount, "Allowance exceeded");

        _balances[from] -= amount;
        _balances[to] += amount;
        _allowances[from][msg.sender] -= amount;
        emit Transfer(from, to, amount);
        return true;
    }

    function burn(uint256 amount) public {
        require(burnEnabled, "Burn is not enabled");
        require(_balances[msg.sender] >= amount, "Insufficient balance to burn");

        _balances[msg.sender] -= amount;
        _totalSupply -= amount;
        emit Transfer(msg.sender, address(0), amount);
    }

    function mint(address to, uint256 amount) public onlyOwner {
        require(mintEnabled, "Mint is not enabled");
        require(to != address(0), "Mint to zero address");

        _totalSupply += amount;
        _balances[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    function transferOwnership(address newOwner) public onlyOwner {
        require(ownershipTransferEnabled, "Ownership transfer is not enabled");
        require(newOwner != address(0), "New owner is zero address");

        address oldOwner = _owner;
        _owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }

    function pause() public onlyOwner {
        require(pausableEnabled, "Pausable is not enabled");
        require(!_paused, "Already paused");
        _paused = true;
        emit Paused(msg.sender);
    }

    function unpause() public onlyOwner {
        require(pausableEnabled, "Pausable is not enabled");
        require(_paused, "Not paused");
        _paused = false;
        emit Unpaused(msg.sender);
    }
}
