import { Exclude, Expose, Type } from "class-transformer";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";
import { TridionRawKeywordValueLogicModel } from "./tridion-raw-keyword-value.logic.model";

/**
 * Tridion component template embedded field.
 */
@Exclude()
export class TridionComponentTemplateEmbeddedFieldLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Field name.
     */
    @Expose()
    public Name?: string;

    /**
     * Field values.
     */
    @Expose()
    public Values?: unknown[];

    /**
     * Field type.
     */
    @Expose()
    public FieldType?: number;

    /**
     * Keyword values.
     */
    @Expose()
    @Type(() => TridionRawKeywordValueLogicModel)
    public KeywordValues?: TridionRawKeywordValueLogicModel[];
}
