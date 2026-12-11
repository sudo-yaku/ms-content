import { DownstreamNotFoundHttpBusinessError } from "@udx-node/base-server";

export class PageInfoDynamicPresentationNotFoundError extends DownstreamNotFoundHttpBusinessError {
    public readonly componentTcmId: string;

    public constructor(componentTcmId: string, error?: unknown) {
        super({
            detail: `No dynamic component presentation found for component "${componentTcmId}"`,
            problem: "not-found",
            title: "Dynamic component presentation not found",
            type: "error:pageinfo-dynamic-presentation-not-found"
        }, error);
        this.componentTcmId = componentTcmId;
    }
}
