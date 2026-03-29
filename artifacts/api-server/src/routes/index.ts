import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth/index";
import scanRouter from "./scan/index";
import styleRouter from "./style/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(scanRouter);
router.use(styleRouter);

export default router;
