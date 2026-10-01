import { overflow } from "./overflow";
import { reentrancy } from "./reentrancy";
import { txOrigin } from "./tx-origin";

// Add a scanner here and it joins the pipeline's <Parallel>.
export const SCANNERS = [reentrancy, txOrigin, overflow];
export { reentrancy, txOrigin, overflow };
