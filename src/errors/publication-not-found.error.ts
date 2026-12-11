import { NotFoundHttpBusinessError } from "@udx-node/base-server";

export class PublicationNotFoundError extends NotFoundHttpBusinessError {
    public constructor(namespaceId: number, siteUrl: string, error?: unknown) {
        super({
            detail: `No publication found with namespaceId "${namespaceId}" and siteUrl "${siteUrl}"`,
            problem: "not-found",
            title: "Publication not found"
        }, error);
    }
}
