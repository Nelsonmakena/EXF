import express from "express";
import { profileData, updateProfile, newAddress } from "../controllers/client/profile.js";
import { authenticateMiddleware, clientChecker } from "../middlewares/authenicationmidleware.js";
import { addVehicle, getVehicles, deleteVehicle } from "../controllers/client/vehicle.js";
import { job, getAllJobs, billing, jobInfo } from "../controllers/jobs.js";
import { TotalNumbersClient } from "../controllers/dashboarb.js";
import { appointmentsDatesList } from "../controllers/appointmentsdates.js";
import { validateUUID } from "../middlewares/uuidValidation.js";
const Router = express.Router();
Router.use(authenticateMiddleware, clientChecker);

// authenticated middleware should read authentication middleware (layer 1)

///dashboard
Router.get("/dashboard", TotalNumbersClient);

//appointment list
Router.get("/appointment-list", appointmentsDatesList);

// profile info
Router.get("/profile-info", profileData);

Router.post("/update-profile", updateProfile);

//adding a new address
Router.put("/new-address", newAddress);

// adding a new vehicle
Router.post("/add-vehicle", addVehicle);

// view client vehicles
Router.get("/vehicle", getVehicles);

// client to delete a vehicle

Router.delete("/delete-vehicle", deleteVehicle);

// client getting a job

Router.put("/new-job", job);

// fetching jobs for a client

Router.get("/jobs", getAllJobs);

// info for a job

Router.get("/jobs/:job_id", validateUUID("job_id"), jobInfo);

//fetch billing

Router.get("/billing", billing);

export default Router;
