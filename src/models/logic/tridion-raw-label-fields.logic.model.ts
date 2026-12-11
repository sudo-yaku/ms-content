import { Exclude, Expose, Type } from "class-transformer";
import { TridionRawFieldLogicModel } from "./tridion-raw-field.logic.model";

/**
 * Fields of a Tridion content-label component.
 * - `Resource` / `ResourceRTF`.
 * - `ResourceMultimedia`: image/asset URL (used by shared labels).
 */
@Exclude()
export class TridionRawLabelFieldsLogicModel {
    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public Resource?: TridionRawFieldLogicModel;

    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public ResourceRTF?: TridionRawFieldLogicModel;

    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public ResourceMultimedia?: TridionRawFieldLogicModel;
}
