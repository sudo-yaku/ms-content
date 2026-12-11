import { Exclude, Expose, Type } from "class-transformer";
import { TridionComponentCategoryLogicModel } from "./tridion-component-category.logic.model";
import { TridionComponentSchemaLogicModel } from "./tridion-component-schema.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Component linked from a Tridion field.
 */
@Exclude()
export class TridionLinkedComponentLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Resolved component URL.
     */
    @Expose()
    public ResolvedUrl?: string | null;

    /**
     * Last published date.
     */
    @Expose()
    public LastPublishedDate?: string;

    /**
     * Revision date.
     */
    @Expose()
    public RevisionDate?: string;

    /**
     * Component schema.
     */
    @Expose()
    @Type(() => TridionComponentSchemaLogicModel)
    public Schema?: TridionComponentSchemaLogicModel;

    /**
     * Component fields.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Fields?: TridionFlattenedFieldsLogicModel;

    /**
     * Component metadata fields.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public MetadataFields?: TridionFlattenedFieldsLogicModel;

    /**
     * Component type.
     */
    @Expose()
    public ComponentType?: number;

    /**
     * Multimedia details.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Multimedia?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Component folder.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Folder?: TridionFlattenedFieldsLogicModel;

    /**
     * Publication ID.
     */
    @Expose()
    public PublicationId?: string | null;

    /**
     * Component publication.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Publication?: TridionFlattenedFieldsLogicModel;

    /**
     * Owning publication.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public OwningPublication?: TridionFlattenedFieldsLogicModel;

    /**
     * Component categories.
     */
    @Expose()
    @Type(() => TridionComponentCategoryLogicModel)
    public Categories?: TridionComponentCategoryLogicModel[];

    /**
     * Component version.
     */
    @Expose()
    public Version?: number;

    /**
     * ECL ID.
     */
    @Expose()
    public EclId?: string | null;

    /**
     * Component ID.
     */
    @Expose()
    public Id?: string;

    /**
     * Component title.
     */
    @Expose()
    public Title?: string;

    /**
     * Extension data.
     */
    @Expose()
    public ExtensionData?: unknown;
}
