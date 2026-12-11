import { Exclude, Expose, Type } from "class-transformer";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";
import { TridionPageTemplateLogicModel } from "./tridion-page-template.logic.model";

/**
 * Tridion page data.
 */
@Exclude()
export class TridionPageDataLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Revision date.
     */
    @Expose()
    public RevisionDate?: string;

    /**
     * Filename.
     */
    @Expose()
    public Filename?: string;

    /**
     * Last published date.
     */
    @Expose()
    public LastPublishedDate?: string;

    /**
     * Page template.
     */
    @Expose()
    @Type(() => TridionPageTemplateLogicModel)
    public PageTemplate?: TridionPageTemplateLogicModel;

    /**
     * Page schema.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Schema?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Metadata fields.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public MetadataFields?: TridionFlattenedFieldsLogicModel;

    /**
     * Component presentations.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public ComponentPresentations?: TridionFlattenedFieldsLogicModel[];

    /**
     * Structure group.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public StructureGroup?: TridionFlattenedFieldsLogicModel;

    /**
     * Page categories.
     */
    @Expose()
    public Categories?: unknown[];

    /**
     * Version.
     */
    @Expose()
    public Version?: number;

    /**
     * Region schema.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public RegionSchema?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Regions.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Regions?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Publication ID.
     */
    @Expose()
    public PublicationId?: string | null;

    /**
     * Publication.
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
     * Page ID.
     */
    @Expose()
    public Id?: string;

    /**
     * Title.
     */
    @Expose()
    public Title?: string;

    /**
     * Extension data.
     */
    @Expose()
    public ExtensionData?: unknown;
}
