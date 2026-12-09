import { Router, type IRouter } from "express";
import healthRouter from "./health";
import museumRouter from "./museum";
import dnaRouter from "./dna";
import journeysRouter from "./journeys";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(museumRouter);
router.use(dnaRouter);
router.use(journeysRouter);
router.use(analyticsRouter);

export default router;
