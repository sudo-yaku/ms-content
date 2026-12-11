import { Exclude, Expose, Type } from "class-transformer";
import { TridionComponentSchemaLogicModel } from "./tridion-component-schema.logic.model";
import { TridionComponentTemplateEmbeddedValueLogicModel } from "./tridion-component-template-embedded-value.logic.model";
import { TridionFieldKeywordLogicModel } from "./tridion-field-keyword.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Tridion component template metadata field.
 */
@Exclude()
export class TridionComponentTemplateMetadataFieldLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Field name.
     */
    @Expose()
    public Name?: string;

    /**
     * Field values.
     */
    @Expose()
    public Values?: string[];

    /**
     * Numeric values.
     */
    @Expose()
    public NumericValues?: number[];

    /**
     * Date values.
     */
    @Expose()
    public DateTimeValues?: string[];

    /**
     * Linked components.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public LinkedComponentValues?: TridionFlattenedFieldsLogicModel[];

    /**
     * Embedded values.
     */
    @Expose()
    @Type(() => TridionComponentTemplateEmbeddedValueLogicModel)
    public EmbeddedValues?: TridionComponentTemplateEmbeddedValueLogicModel[] | null;

    /**
     * Embedded schema.
     */
    @Expose()
    @Type(() => TridionComponentSchemaLogicModel)
    public EmbeddedSchema?: TridionComponentSchemaLogicModel | null;

    /**
     * Field type.
     */
    @Expose()
    public FieldType?: number;

    /**
     * Category name for taxonomy fields.
     */
    @Expose()
    public CategoryName?: string | null;

    /**
     * Category ID for taxonomy fields.
     */
    @Expose()
    public CategoryId?: string | null;

    /**
     * Field XPath.
     */
    @Expose()
    public XPath?: string | null;

    /**
     * Keyword values.
     */
    @Expose()
    @Type(() => TridionFieldKeywordLogicModel)
    public KeywordValues?: TridionFieldKeywordLogicModel[];
}
