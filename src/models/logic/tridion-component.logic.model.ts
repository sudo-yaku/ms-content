import { THROW_ERROR, TransformObject, TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionComponentCategoryLogicModel } from "./tridion-component-category.logic.model";
import { TridionComponentSchemaLogicModel } from "./tridion-component-schema.logic.model";
import { TridionFieldsLogicModel } from "./tridion-fields.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * The subset of a published Tridion component the pageinfo transforms depend on.
 */
@Exclude()
export class TridionComponentLogicModel extends TridionFlattenedFieldsLogicModel {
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

    @Expose()
    @TransformString("Id", THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    public id: string;

    @Expose()
    @TransformObject("Fields", () => TridionFieldsLogicModel, THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    @Type(() => TridionFieldsLogicModel)
    public fields: TridionFieldsLogicModel;
}
