require("dotenv").config({path: require("path").join(__dirname, "../.env")});
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const geocoder = require("@mapbox/mapbox-sdk/services/geocoding.js")({accessToken: process.env.MAP_TOKEN});

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderLust";

async function initDB() {
    await mongoose.connect("mongodb://127.0.0.1:27017/wanderLust");
    const owner = await User.findOne();
    if (!owner) throw new Error("Sign up one user First");

    const docs = [];
    for(const item of initData.data){
        const res = await geocoder.forwardGeocode({query: `${item.location},${item.country}`, limit: 1}).send();
        docs.push({
            ...item,
            image: { url: item.image || initData.data[0].image, filename: "listingimage"},
            owner: owner._id,
            geometry: res.body.features[0].geometry,
        });
    }

    await Listing.deleteMany({});
    await Listing.insertMany(docs);
    console.log("data was initialized");
}

initDB().catch(console.log).finally(() => mongoose.disconnect());


// async function main() {
//     await mongoose.connect(MONGO_URL);
// }

// main().then(() => {
//     console.log("connected to DB")
// }).catch((err) => {
//     console.log(err);
// });

// const initDB = async () => {
//    await Listing.deleteMany({});
//    initData.data = initData.data.map((obj) => ({
//     ...obj, owner: " 6b25116e39664664f3d3c480",
//    }))
//    await Listing.insertMany(initData.data);
//    console.log("data was initialized")
// }

// initDB();