
import { Router } from "express";
import userAuth, { userOrServiceAuth } from "../../../auth/middleware/userAuth.js";
import {
    createDomainController,
    getDomainsController,
    getDomainTreeController,
    createSubdomainController,
    updateDomainController,
    deleteDomainController,
    updateSubdomainController,
    deleteSubdomainController

} from "./domainController.js";

const router = Router();

router.post("/", userOrServiceAuth, createDomainController);

// Existing flat list; retained for current consumers.
router.get("/", userOrServiceAuth, getDomainsController);

// Full nested tree for the My Domains UI.
router.get("/tree", userOrServiceAuth, getDomainTreeController);

// Create a root or nested subdomain.
router.post(
    "/:domainId/subdomains",
    userOrServiceAuth,
    createSubdomainController
);

router.patch("/:domainId", userOrServiceAuth, updateDomainController);
router.delete("/:domainId", userOrServiceAuth, deleteDomainController);

router.patch(
    "/:domainId/subdomains/:subdomainId",
    userOrServiceAuth,
    updateSubdomainController
);

router.delete(
    "/:domainId/subdomains/:subdomainId",
    userOrServiceAuth,
    deleteSubdomainController
);

export default router;
