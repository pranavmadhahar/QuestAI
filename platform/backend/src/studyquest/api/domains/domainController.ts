import type { Request, Response } from "express";
import {createDomain, getDomains, updateDomain, deleteDomain} from "./domainService.js";
    
  
// Create a new StudyQuest domain
export async function createDomainController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;
        const { name } = req.body;


        if (!name) {
            return res.status(400).json({
                message: "Domain name is required"
            });
        }


        const domain = await createDomain(
            userId,
            name
        );


        return res.status(201).json({
            message: "Domain created successfully",
            domain
        });

    } catch (error) {

        console.error("Create domain error:", error);

        return res.status(500).json({
            message: "Failed to create domain"
        });
    }
}


// Get all StudyQuest domains
export async function getDomainsController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;

        const domains = await getDomains(userId);

        return res.status(200).json({
            domains
        });

    } catch (error) {

        console.error("Get domains error:", error);

        return res.status(500).json({
            message: "Failed to get domains"
        });
    }
}

// Update a StudyQuest domain
export async function updateDomainController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);
        const { name } = req.body;


        if (Number.isNaN(domainId)) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }


        if (!name) {
            return res.status(400).json({
                message: "Domain name is required"
            });
        }


        const domain = await updateDomain(
            userId,
            domainId,
            name
        );


        if (!domain) {
            return res.status(404).json({
                message: "Domain not found"
            });
        }


        return res.status(200).json({
            message: "Domain updated successfully",
            domain
        });

    } catch (error) {

        console.error("Update domain error:", error);

        return res.status(500).json({
            message: "Failed to update domain"
        });
    }
}


// Delete a StudyQuest domain
export async function deleteDomainController(
    req: Request,
    res: Response
) {

    try {

        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);


        if (Number.isNaN(domainId)) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }


        const domain = await deleteDomain(
            userId,
            domainId
        );


        if (!domain) {
            return res.status(404).json({
                message: "Domain not found"
            });
        }


        return res.status(200).json({
            message: "Domain deleted successfully"
        });

    } catch (error) {

        console.error("Delete domain error:", error);

        return res.status(500).json({
            message: "Failed to delete domain"
        });
    }
}