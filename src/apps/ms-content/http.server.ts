import { BaseServer } from "@udx-node/base-server";
import { Logger } from "@udx-node/logger";
import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { ContentCrudController } from "../../api/content-crud/content-crud.controller";
import { ContentLabelsCrudController } from "../../api/content-labels-crud/content-labels-crud.controller";
import { PagesCrudController } from "../../api/pages-crud/pages-crud.controller";
import { TmContentCrudController } from "../../api/tm-content-crud/tm-content-crud.controller";
import { env } from "../../env";

/**
 * HTTP Server Class
 */
export class HttpServer extends BaseServer {

    public constructor(logger: Logger) {
        super({
            env,
            logger,
            controllers: [
                ContentCrudController,
                ContentLabelsCrudController,
                PagesCrudController,
                TmContentCrudController
            ],
            resortAreaCodes: ContentResortAreaCodeEnum
        });
    }
}
