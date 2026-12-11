import { Exclude, Expose, Type } from "class-transformer";
import { TridionRawFieldLogicModel } from "./tridion-raw-field.logic.model";

/**
 * One entry inside a Tridion `KeywordValues` array.
 *
 */
@Exclude()
export class TridionRawKeywordValueLogicModel {
    @Expose()
    public Key?: string;

    @Expose()
    public Description?: string;

    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public MetadataFields?: TridionRawFieldLogicModel;
}
