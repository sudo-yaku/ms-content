import { Exclude, Expose, Type } from "class-transformer";
import { TridionComponentSchemaLogicModel } from "./tridion-component-schema.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";
import { TridionKeywordDetailLogicModel } from "./tridion-keyword-detail.logic.model";
import { TridionLinkedComponentLogicModel } from "./tridion-linked-component.logic.model";

/**
 * Component field with the nested values returned by Tridion.
 */
@Exclude()
export class TridionDetailedComponentFieldLogicModel {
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
    @Type(() => TridionLinkedComponentLogicModel)
    public LinkedComponentValues?: TridionLinkedComponentLogicModel[];

    /**
     * Embedded field values.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public EmbeddedValues?: TridionFlattenedFieldsLogicModel[] | null;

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
     * Field XPath.
     */
    @Expose()
    public XPath?: string | null;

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
     * Keyword values.
     */
    @Expose()
    @Type(() => TridionKeywordDetailLogicModel)
    public KeywordValues?: TridionKeywordDetailLogicModel[];
}
