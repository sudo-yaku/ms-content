import { TransformString } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionComponentTemplateMetadataFieldsLogicModel } from "./tridion-component-template-metadata-fields.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Tridion component template.
 */
@Exclude()
export class TridionComponentTemplateLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Output format.
     */
    @Expose()
    public OutputFormat?: string;

    /**
     * Revision date.
     */
    @Expose()
    public RevisionDate?: string;

    /**
     * Metadata fields.
     */
    @Expose()
    @Type(() => TridionComponentTemplateMetadataFieldsLogicModel)
    public MetadataFields?: TridionComponentTemplateMetadataFieldsLogicModel | null;

    /**
     * Template folder.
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
     * Template publication.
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
     * Component template ID.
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

    @Expose()
    @TransformString("Id", undefined, [TransformGroupEnum.FROM_TRIDION])
    public id?: string;
}
