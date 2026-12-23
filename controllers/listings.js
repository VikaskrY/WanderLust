const { Query } = require("mongoose");
const Listing = require("../models/listing");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken});

module.exports.index = async(req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", {allListings});
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews", 
            populate: { 
                path: "author",
        },
    }).populate("owner") ;
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/show.ejs", {listing});
}

module.exports.createListing = async (req,res, next) => {
    let response = await geocodingClient
        .forwardGeocode({
            query: req.body.listing.location,
            limit: 1,
        })
        .send();

        if(!req.file){
            req.flash("error","Please upload an image for the listing.");
            return res.redirect("/listings/new");
        }

        let url = req.file.path;
        let filename = req.file.filename;

        const newListing = new Listing(req.body.listing);
        newListing.owner = req.user._id;
        newListing.image = {url, filename};

        if(!response.body.features.length){
            req.flash("error","Location not found");
            return res.redirect("/listings/new");
        }
        newListing.geometry = response.body.features[0].geometry;

        let savedListing = await newListing.save();
        console.log(savedListing);

        req.flash("success","New Listing Created");
        res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
        req.flash("error","Your request does not exist");
        return res.redirect("/listings");
    }

    let originalImageUrl = listing.image?.url? listing.image.url.replace("/upload", "/upload/w_250") : "";

    res.render("listings/edit.ejs", {listing, originalImageUrl});
};    

module.exports.updateListing = async (req, res) => {
  let { id } = req.params;
  const existingListing = await Listing.findById(id);

  if (!existingListing) {
    req.flash("error", "Listing you requested for does not exist!");
    return res.redirect("/listings");
  }

  const locationChanged =
    req.body.listing.location &&
    req.body.listing.location.trim() !== existingListing.location;

  // Apply updated form fields
  existingListing.set(req.body.listing);

  // Re-run Mapbox geocoding only if the location changed
  if (locationChanged) {
    let response = await geocodingClient
      .forwardGeocode({
        query: req.body.listing.location,
        limit: 1,
      })
      .send();

    if (response.body.features.length) {
      existingListing.geometry = response.body.features[0].geometry;
    }
  }

  // Update image only if a new file was uploaded
  if (typeof req.file !== "undefined") {
    let url = req.file.path;
    let filename = req.file.filename;
    existingListing.image = { url, filename };
  }

  await existingListing.save();
  req.flash("success", "Listing Updated!");
  res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing Deleted!")
    res.redirect("/listings");
};