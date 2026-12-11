import { Exclude, Expose } from "class-transformer";

@Exclude()
export class SiteAttributeLogicModel {
    /**
     * the site's id attribute
     */
    @Expose()
    public "@id": string;

    /**
     * the site's title attribute
     */
    @Expose()
    public "@title": string;

    /**
     * the site's url attribute
     */
    @Expose()
    public "@url": string;
}
