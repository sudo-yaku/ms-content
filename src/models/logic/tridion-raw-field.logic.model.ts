import { Exclude, Expose, Type } from "class-transformer";
import { TridionRawComponentLogicModel } from "./tridion-raw-component.logic.model";
import { TridionRawKeywordValueLogicModel } from "./tridion-raw-keyword-value.logic.model";

/**
 * Entry point `component.fields` / `component.Metafields` / `EmbeddedValues[i]`.map
 */
@Exclude()
export class TridionRawFieldLogicModel {
    @Expose()
    public FieldType?: number;

    @Expose()
    public Values?: unknown[];

    @Expose()
    @Type(() => TridionRawComponentLogicModel)
    public LinkedComponentValues?: TridionRawComponentLogicModel[];

    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public EmbeddedValues?: TridionRawFieldLogicModel[];

    @Expose()
    @Type(() => TridionRawKeywordValueLogicModel)
    public KeywordValues?: TridionRawKeywordValueLogicModel[];
}
