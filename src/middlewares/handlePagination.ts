import express from 'express';
import type { PaginationType } from '../types/index.ts';

const handlePagination = (req: express.Request & PaginationType, res: express.Response, next: express.NextFunction) => {
    const requestedPage = Number(req.query.page ?? 1);
    const requestedPerPage = Number(req.query.perPage ?? 20);

    if (!Number.isInteger(requestedPage) || requestedPage < 1 ||
        !Number.isInteger(requestedPerPage) || requestedPerPage < 1) {
        return res.status(400).json({
            success: false,
            message: "page and perPage must be positive integers"
        });
    }

    const limit = Math.min(requestedPerPage, 100);
    const page = requestedPage;

    req.limit = limit;
    req.skip = (page - 1) * limit;
    req.page = page;

    next();
}

export { handlePagination };