import { Router } from "express";
import userAuth from "../../../auth/middleware/userAuth.js";
import {createDomainController, getDomainsController, updateDomainController, deleteDomainController} from "./domainController.js";


const router = Router();


// Create a new StudyQuest domain
router.post(
    "/",
    userAuth,
    createDomainController
);


// list domains
router.get(
    "/",
    userAuth,
    getDomainsController
);

// update a domain name
router.patch(
    "/:domainId",
    userAuth,
    updateDomainController
);

// Delete Domain
router.delete(
    "/:domainId",
    userAuth,
    deleteDomainController
);




export default router;