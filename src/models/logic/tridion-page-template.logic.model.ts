import { Exclude, Expose, Type } from "class-transformer";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Tridion page template.
 */
@Exclude()
export class TridionPageTemplateLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * File extension.
     */
    @Expose()
    public FileExtension?: string;

    /**
     * Revision date.
     */
    @Expose()
    public RevisionDate?: string;

    /**
     * Page template folder.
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
     * Page template publication.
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
     * Page template ID.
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
