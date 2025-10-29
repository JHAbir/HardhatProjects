const {ethers} = require("hardhat");
const {expect} = require("chai");

describe("Testing Twitter Contract", async function() {
  let conInstance;
  let owner;
  let manager;
  let user_1;
  let user_2;
  beforeEach(async function () {
    conInstance = await (await ethers.getContractFactory("TwitterContract")).deploy();

    [owner, manager, user_1, user_2] = await ethers.getSigners();
  });
  
  it("postTweet function => owner is posting tweet by himself", async function () {
    const content = "It is first -1- tweet post";
    const content2 = "It is second -2- tweet post";

    // owner/author is posted the tweet
    const tx = await conInstance.postTweet(owner.address, content);
    const tx2 = await conInstance.postTweet(owner.address, content2);

    const tweetOfUser = await conInstance.getAllTweetOfUser(owner.address);

    // checks is the tweet posted correctly 
    expect(tweetOfUser[0].tweet).to.equal(content);
    expect(tweetOfUser[0].author).to.equal(owner.address);

    const block = await ethers.provider.getBlock(tx.blockNumber);
    expect(tweetOfUser[0].creationTime).to.equal(block.timestamp);

    expect(tweetOfUser[1].tweet).to.equal(content2);
    expect(tweetOfUser[1].author).to.equal(owner.address);
    
    const block2 = await ethers.provider.getBlock(tx2.blockNumber);
    expect(tweetOfUser[1].creationTime).to.equal(block2.timestamp);
  });

  it("postTweet function => except owner if anyone try to post tweet it should be reverted", async function () {
    const content = "It is first -1- tweet post";

    await expect(conInstance.connect(user_1).postTweet(owner.address, content)).to.be.revertedWith("Access denied");
  });

  it("giveAccess => to manager and he should post tweet on behalf of owner/author", async function(){
    const content = "This tweet is from manager on behalf author";
    await conInstance.giveAccess(manager.address);

    await conInstance.connect(manager).postTweet(owner.address, content);

    const tx = await conInstance.getAllTweetOfUser(owner.address);
    expect(tx[0].tweet).to.equal(content);

    // Terminate the manager. Access of manager is declined
    await conInstance.denyAccess(manager.address);

    await expect(conInstance.connect(manager).postTweet(owner.address, "Tweet on behalf of owner/author")).to.be.revertedWith("Access denied");
  });

  it("denyAccess => to manager then he naver can post tweet or handle tweeter account of owner",async function() {
    await conInstance.denyAccess(manager.address);

    await expect(conInstance.connect(manager).postTweet(owner.address, "Tweet on behalf of owner/author")).to.be.revertedWith("Access denied");
  })

  it("sendMessage & seeMessage => of user to user", async function(){
    await conInstance.sendMessage(owner.address, user_1.address, "From owner to user 1");

    // checks sent message 
    const tx = await conInstance.connect(user_1).seeMessage(owner.address, user_1.address);
    expect(tx[0]).to.equal("From owner to user 1");
    
    await conInstance.connect(user_2).sendMessage(user_2.address, manager.address, "From user 2 to manager");
    
    const tx2 = await conInstance.connect(manager).seeMessage(user_2.address, manager.address);
    expect(tx2[0]).to.equal("From user 2 to manager");
    
    await conInstance.connect(user_1).sendMessage(user_1.address, user_2.address, "From user 1 to user 2");
  
    const tx3 = await conInstance.connect(user_2).seeMessage(user_1.address, user_2.address);
    expect(tx3[0]).to.equal("From user 1 to user 2");

    // checks whether right person sending & seeing message or not
    await expect(conInstance.sendMessage(user_1.address, user_2.address, "I am not user 1, I'm the owner")).to.be.reverted;

    await expect(conInstance.seeMessage(user_2.address, manager.address)).to.be.reverted;
  });

  it("follow => multiple user can follow a person and that person can see how many user is following him",async function(){
    const leader = owner.address;
    await conInstance.connect(manager).follow(leader);
    await conInstance.connect(user_1).follow(leader);
    await conInstance.connect(user_2).follow(leader);

    const followers = await conInstance.getFollower();
    expect(followers[0]).to.equal(manager.address);
    expect(followers[1]).to.equal(user_1.address);
    expect(followers[2]).to.equal(user_2.address);
  });
  
it("should allow any user to post a tweet for themselves", async function () {
    const content = "This is user_1's own tweet";
    
    await conInstance.connect(user_1).postTweet(user_1.address, content);
    
    const tweetOfUser = await conInstance.getAllTweetOfUser(user_1.address);
    expect(tweetOfUser[0].tweet).to.equal(content);
    expect(tweetOfUser[0].author).to.equal(user_1.address);
  });

  it("getLatestTweets => of all user",async function(){
    const tweet1 = "It is first ==1== tweet";
    const tweet2 = "It is second ==2== tweet";
    const tweet3 = "It is third ==3== tweet";
    const tweet4 = "It is fourth ==4== tweet";
    const tweet5 = "It is fifth ==5== tweet";
    const tweet6 = "It is sixth ==6== tweet";

    // post tweets
    await conInstance.postTweet(owner.address, tweet1);
    await conInstance.connect(user_2).postTweet(user_2.address, tweet2);
    await conInstance.connect(manager).postTweet(manager.address, tweet3);
    await conInstance.connect(user_1).postTweet(user_1.address, tweet4);
    await conInstance.postTweet(owner.address, tweet5);
    await conInstance.connect(user_2).postTweet(user_2.address, tweet6);

    // checks tweets posted correctly
    const allTweet = await conInstance.getLatestTweets(6);
    expect(allTweet[0]).to.equal(tweet6);
    expect(allTweet[1]).to.equal(tweet5);
    expect(allTweet[2]).to.equal(tweet4);
    expect(allTweet[3]).to.equal(tweet3);
    expect(allTweet[4]).to.equal(tweet2);
    expect(allTweet[5]).to.equal(tweet1);

    // if want to see tweets more than tweets have than it will be reverted
    await expect(conInstance.getLatestTweets(7)).to.be.revertedWith("This number of tweet not available so give lesser number");
  });

  it("getLatestTweetsOfUser => will get specific tweet of specific user/author",async function(){
    const tweet1 = "It is first ==1== tweet";
    const tweet2 = "It is second ==2== tweet";
    const tweet3 = "It is third ==3== tweet";
    const tweet4 = "It is fourth ==4== tweet";
    const tweet5 = "It is fifth ==5== tweet";
    const tweet6 = "It is sixth ==6== tweet";

    await conInstance.postTweet(owner.address, tweet1);
    await conInstance.connect(user_2).postTweet(user_2.address, tweet2);
    await conInstance.postTweet(owner.address, tweet3);
    await conInstance.connect(manager).postTweet(manager.address, tweet4);
    await conInstance.postTweet(owner.address, tweet5);
    await conInstance.connect(user_1).postTweet(user_1.address, tweet6);
  
    const allTweet = await conInstance.getLatestTweetsOfUser(owner.address, 3);
    
    // checks latest tweets of specific user
    expect(allTweet[0]).to.equal(tweet5);
    expect(allTweet[1]).to.equal(tweet3);
    expect(allTweet[2]).to.equal(tweet1);
  });
});