import { TridionPageResponseModel } from "@udx-node/tridion-connector";
import { Exclude, Expose } from "class-transformer";

@Exclude()
export class TridionPageResponseLogicModel extends TridionPageResponseModel {
    @Expose()
    public id: string;

    @Expose()
    public RevisionDate: string;

    @Expose()
    public data: unknown;
}
