import { Exclude, Expose, Type } from "class-transformer";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Keyword value returned with taxonomy details.
 */
@Exclude()
export class TridionKeywordDetailLogicModel {
    /**
     * Root keyword flag.
     */
    @Expose()
    public IsRoot?: boolean;

    /**
     * Abstract keyword flag.
     */
    @Expose()
    public IsAbstract?: boolean;

    /**
     * Keyword description.
     */
    @Expose()
    public Description?: string;

    /**
     * Keyword key.
     */
    @Expose()
    public Key?: string;

    /**
     * Taxonomy ID.
     */
    @Expose()
    public TaxonomyId?: string;

    /**
     * Keyword path.
     */
    @Expose()
    public Path?: string;

    /**
     * Related keywords.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public RelatedKeywords?: TridionFlattenedFieldsLogicModel[];

    /**
     * Parent keywords.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public ParentKeywords?: TridionFlattenedFieldsLogicModel[];

    /**
     * Keyword metadata fields.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public MetadataFields?: TridionFlattenedFieldsLogicModel;

    /**
     * Keyword metadata schema.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public MetadataSchema?: TridionFlattenedFieldsLogicModel | null;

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
    public Publication?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Owning publication.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public OwningPublication?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Keyword ID.
     */
    @Expose()
    public Id?: string;

    /**
     * Keyword title.
     */
    @Expose()
    public Title?: string;

    /**
     * Extension data.
     */
    @Expose()
    public ExtensionData?: unknown;
}
