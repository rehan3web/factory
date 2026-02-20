// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./ERC20Token.sol";

contract TokenFactory {
    event TokenCreated(
        address indexed tokenAddress,
        address indexed creator,
        string name,
        string symbol,
        uint256 totalSupply,
        uint256 chainId
    );

    struct TokenInfo {
        address tokenAddress;
        string name;
        string symbol;
        uint256 totalSupply;
        uint256 chainId;
    }

    mapping(address => TokenInfo[]) private _creatorTokens;
    address[] private _allTokens;

    function createToken(
        string memory name_,
        string memory symbol_,
        uint256 initialSupply_,
        bool burnEnabled_,
        bool mintEnabled_,
        bool ownershipTransferEnabled_,
        bool pausableEnabled_
    ) external returns (address) {
        ERC20Token token = new ERC20Token(
            name_,
            symbol_,
            initialSupply_,
            msg.sender,
            burnEnabled_,
            mintEnabled_,
            ownershipTransferEnabled_,
            pausableEnabled_
        );

        address tokenAddress = address(token);
        uint256 chainId = block.chainid;

        _creatorTokens[msg.sender].push(TokenInfo({
            tokenAddress: tokenAddress,
            name: name_,
            symbol: symbol_,
            totalSupply: initialSupply_,
            chainId: chainId
        }));

        _allTokens.push(tokenAddress);

        emit TokenCreated(tokenAddress, msg.sender, name_, symbol_, initialSupply_, chainId);

        return tokenAddress;
    }

    function getTokensByCreator(address creator) external view returns (TokenInfo[] memory) {
        return _creatorTokens[creator];
    }

    function getAllTokens() external view returns (address[] memory) {
        return _allTokens;
    }

    function getTokenCount() external view returns (uint256) {
        return _allTokens.length;
    }
}
