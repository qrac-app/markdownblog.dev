import router from "./router";
import { authComponent, createAuth } from "./auth";

const http = router;

authComponent.registerRoutes(http, createAuth);

export default http;
