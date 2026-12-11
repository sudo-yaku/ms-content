import { Exclude, Expose, Type } from "class-transformer";
import { TridionPageDataLogicModel } from "./tridion-page-data.logic.model";

/**
 * Tridion GraphQL page response.
 */
@Exclude()
export class TridionPageGraphQlResponseLogicModel {
    /**
     * Requested page ID.
     */
    @Expose()
    public id: string;

    /**
     * Response schema.
     */
    @Expose()
    public schema: string;

    /**
     * Page data.
     */
    @Expose()
    @Type(() => TridionPageDataLogicModel)
    public data: TridionPageDataLogicModel;
}
