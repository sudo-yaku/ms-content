import { Exclude, Expose, Type } from "class-transformer";
import { SitesLogicModel } from "./sites.logic.model";

/**
 * Represents the formatted sites response structure.
 */
@Exclude()
export class FormattedSitesLogicModel {
    /**
     * The sites after being formatted
     */
    @Expose()
    @Type(() => SitesLogicModel)
    public sites: SitesLogicModel;
}
