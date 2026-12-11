import { Exclude, Expose, Type } from "class-transformer";
import { SiteAttributeLogicModel } from "./site-attribute.logic.model";

@Exclude()
export class SitesLogicModel {
    /**
     * When the sites where last updated
     */
    @Expose()
    public "@lastUpdated": string;

    /**
     * the sites that belong to the sitemap request
     */
    @Expose()
    @Type(() => SiteAttributeLogicModel)
    public site: SiteAttributeLogicModel[];
}
