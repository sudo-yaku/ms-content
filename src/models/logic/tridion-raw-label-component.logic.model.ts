import { Exclude, Expose, Type } from "class-transformer";
import { TridionRawLabelFieldsLogicModel } from "./tridion-raw-label-fields.logic.model";

/**
 * Tridion GraphQL Component shape returned inside a content-label
 * componentPresentations edge
 */
@Exclude()
export class TridionRawLabelComponentLogicModel {
    @Expose()
    @Type(() => TridionRawLabelFieldsLogicModel)
    public Fields?: TridionRawLabelFieldsLogicModel;

    /**
     * ISO date string for the component's last successful publish.
     */
    @Expose()
    public LastPublishedDate?: string;

    /**
     * ISO date string for the component's last revision, used as a fallback
     * when `LastPublishedDate` is not present.
     */
    @Expose()
    public RevisionDate?: string;
}
