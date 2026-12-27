const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

(async () => {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();

  process.env.ATLASDB_URL = uri;
  process.env.SECRET = process.env.SECRET || "local-dev-secret";
  process.env.MAP_TOKEN =
    process.env.MAP_TOKEN || "pk." + Buffer.from(JSON.stringify({ u: "local" })).toString("base64");
  process.env.CLOUD_NAME = process.env.CLOUD_NAME || "demo";
  process.env.CLOUD_API_KEY = process.env.CLOUD_API_KEY || "0";
  process.env.CLOUD_API_SECRET = process.env.CLOUD_API_SECRET || "demo";

  const User = require("./models/user");
  const Listing = require("./models/listing");
  const { data } = require("./init/data");

  await mongoose.connect(uri);

  const ownerId = new mongoose.Types.ObjectId("66567b03fda820235197b582");
  const existing = await User.findById(ownerId);
  if (!existing) {
    await User.register(
      new User({ _id: ownerId, email: "demo@rentalstays.local", username: "demo" }),
      "password"
    );
  }

  const listings = data.map((doc) => ({
    _id: doc._id?.$oid,
    title: doc.title,
    description: doc.description,
    image: doc.image,
    price: doc.price,
    location: doc.location,
    country: doc.country,
    owner: ownerId,
    geometry: doc.geometry,
    category: doc.category,
  }));

  await Listing.deleteMany({});
  await Listing.insertMany(listings);
  console.log(`Seeded ${listings.length} listings into in-memory MongoDB`);

  require("./app.js");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
