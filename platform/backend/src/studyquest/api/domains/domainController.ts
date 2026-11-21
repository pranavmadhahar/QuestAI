
import type { Request, Response } from "express";
import {
    createDomain,
    getDomains,
    getDomainTree,
    createSubdomain,
    updateDomain,
    deleteDomain,
    updateSubdomain,
    deleteSubdomain,
} from "./domainService.js";

// Create a domain for the authenticated user.
export async function createDomainController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const name = req.body.name?.trim();

        if (!name) {
            return res.status(400).json({
                message: "Domain name is required"
            });
        }

        const domain = await createDomain(userId, name);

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

// Retrieve all domains belonging to the authenticated user.
export async function getDomainsController(
    req: Request,
    res: Response
) {
    try {
        const domains = await getDomains(req.user!.id);
        return res.status(200).json({ domains });
    } catch (error) {
        console.error("Get domains error:", error);
        return res.status(500).json({
            message: "Failed to get domains"
        });
    }
}

// Retrieve the user's domains with their nested subdomain hierarchy.
export async function getDomainTreeController(
    req: Request,
    res: Response
) {
    try {
        const tree = await getDomainTree(req.user!.id);
        return res.status(200).json({ domains: tree });
    } catch (error) {
        console.error("Get domain tree error:", error);
        return res.status(500).json({
            message: "Failed to get domain tree"
        });
    }
}

// Create a subdomain within a domain, optionally under a parent subdomain.
export async function createSubdomainController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);
        const name = req.body.name?.trim();
        const rawParentId = req.body.parentId;

        if (!Number.isInteger(domainId) || domainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        if (!name) {
            return res.status(400).json({
                message: "Subdomain name is required"
            });
        }

        let parentId: number | null = null;

        if (
            rawParentId !== undefined &&
            rawParentId !== null &&
            rawParentId !== ""
        ) {
            parentId = Number(rawParentId);

            if (!Number.isInteger(parentId) || parentId <= 0) {
                return res.status(400).json({
                    message: "Invalid parent subdomain ID"
                });
            }
        }

        const result = await createSubdomain(
            userId,
            domainId,
            name,
            parentId
        );

        if (result.error === "domain_not_found") {
            return res.status(404).json({
                message: "Domain not found"
            });
        }

        if (result.error === "parent_not_found") {
            return res.status(400).json({
                message: "Parent subdomain not found in this domain"
            });
        }

        return res.status(201).json({
            message: "Subdomain created successfully",
            subdomain: result.subdomain
        });
    } catch (error) {
        console.error("Create subdomain error:", error);
        return res.status(500).json({
            message: "Failed to create subdomain"
        });
    }
}

// Rename an existing domain belonging to the authenticated user.
export async function updateDomainController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);
        const name = req.body.name?.trim();

        if (!Number.isInteger(domainId) || domainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        if (!name) {
            return res.status(400).json({
                message: "Domain name is required"
            });
        }

        const domain = await updateDomain(userId, domainId, name);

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

// Delete a domain belonging to the authenticated user.
export async function deleteDomainController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);

        if (!Number.isInteger(domainId) || domainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain ID"
            });
        }

        const domain = await deleteDomain(userId, domainId);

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

// Rename a subdomain within the specified domain.
export async function updateSubdomainController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);
        const subdomainId = Number(req.params.subdomainId);
        const name = req.body.name?.trim();

        if (!Number.isInteger(domainId) || domainId <= 0 ||
            !Number.isInteger(subdomainId) || subdomainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain or subdomain ID"
            });
        }

        if (!name) {
            return res.status(400).json({
                message: "Subdomain name is required"
            });
        }

        const subdomain = await updateSubdomain(
            userId,
            domainId,
            subdomainId,
            name
        );

        if (!subdomain) {
            return res.status(404).json({
                message: "Subdomain not found"
            });
        }

        return res.status(200).json({
            message: "Subdomain updated successfully",
            subdomain
        });
    } catch (error) {
        console.error("Update subdomain error:", error);
        return res.status(500).json({
            message: "Failed to update subdomain"
        });
    }
}

// Delete a subdomain after checking that it contains no files or child subdomains.
export async function deleteSubdomainController(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user!.id;
        const domainId = Number(req.params.domainId);
        const subdomainId = Number(req.params.subdomainId);

        if (!Number.isInteger(domainId) || domainId <= 0 ||
            !Number.isInteger(subdomainId) || subdomainId <= 0) {
            return res.status(400).json({
                message: "Invalid domain or subdomain ID"
            });
        }

        const result = await deleteSubdomain(
            userId,
            domainId,
            subdomainId
        );

        if (result.error === "subdomain_not_found") {
            return res.status(404).json({
                message: "Subdomain not found"
            });
        }

        if (result.error === "subdomain_not_empty") {
            return res.status(409).json({
                message: "Cannot delete a subdomain that contains files or child subdomains"
            });
        }

        return res.status(200).json({
            message: "Subdomain deleted successfully"
        });

    } catch (error) {
        console.error("Delete subdomain error:", error);
        return res.status(500).json({
            message: "Failed to delete subdomain"
        });
    }
}
