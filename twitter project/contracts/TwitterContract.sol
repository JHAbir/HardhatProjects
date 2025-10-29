//SPDX-License-Identifier: MIT

pragma solidity ^0.8.28;
contract TwitterContract {

    struct TweetStorage{
        string tweet;
        address author;
        uint creationTime;
    } 

    struct Message{
        string content;
        address from;
        address to;
        uint256 createdAt;
    }

    mapping(address => TweetStorage[]) public storeTweet;
    mapping(address => mapping(address => string[])) private storeMessage;
    mapping(address => address[]) private followerIndex;
    mapping(address => mapping(address => bool)) public mediaManager;

    string[] storeAllTweet;
    
    modifier checkAuthority(address _addr){
        require(_addr == msg.sender || mediaManager[_addr][msg.sender], "Access denied");
        _;
    }

//To post tweet need to give address of author/content creator
    function postTweet(address _fromAuthor, string calldata _content) public checkAuthority(_fromAuthor){
        // Store all tweets of every users
        storeAllTweet.push(_content);

        // Store all tweets of each users separately
        storeTweet[_fromAuthor].push(TweetStorage(_content, _fromAuthor, block.timestamp));
    }
    
//To send message need to give sender and receiver address 
    function sendMessage(address _from, address _to, string calldata _message) public checkAuthority(_from) {
        storeMessage[_from][_to].push( _message);
    }

    function seeMessage(address _sender,address _recipient ) public view checkAuthority(_recipient) returns(string[] memory){
        return storeMessage[_sender][_recipient];
    }

    function follow(address _giveAddress) public {
        followerIndex[_giveAddress].push(msg.sender);
    }

    function getFollower() public view returns(address[] memory){
        return followerIndex[msg.sender];
    }

    function getAllTweetOfUser(address _giveAddress) public view returns(TweetStorage[] memory){
        return storeTweet[_giveAddress];
    }

    function giveAccess(address _access) public {
        mediaManager[msg.sender][_access]  =  true;
    }

    function denyAccess(address _deny) public {
        mediaManager[msg.sender][_deny] = false;
    }

// this will show latest tweets of all users. How many you want to see
    function getLatestTweets(uint _giveNumber) public view returns(string[] memory){
        //_giveNumber has to greater than storeAllTweet
        require(_giveNumber <= storeAllTweet.length,"This number of tweet not available so give lesser number");
        string[] memory AllTweet = storeAllTweet; // Storing all tweets in local variable
        string[] memory leatestTweets = new string[](_giveNumber);
        for(uint i; i < _giveNumber; i++){
            leatestTweets[i] = AllTweet[AllTweet.length - 1 - i]; 
        }
        return leatestTweets;
    }

//This will show latest tweet of a single particular user
    function getLatestTweetsOfUser(address _giveAddress,uint _giveNumber) public view returns(string[] memory){
        TweetStorage[] memory _storeAllTweet = getAllTweetOfUser(_giveAddress);
        string[] memory storeTweets = new string[](_storeAllTweet.length);
        string[] memory storeLatestTweets = new string[](_giveNumber);
        
        for(uint i; i < _storeAllTweet.length; i++){ //stores only string(tweets) from struct
            storeTweets[i] = _storeAllTweet[i].tweet;
        }
        for(uint i; i < _giveNumber; i++){ //stores latest string(tweets)
            storeLatestTweets[i] = storeTweets[storeTweets.length - 1 - i];
        }

        return storeLatestTweets;
    }
}
