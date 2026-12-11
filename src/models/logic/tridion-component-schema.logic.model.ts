import { Exclude, Expose, Type } from "class-transformer";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Schema assigned to a Tridion component.
 */
@Exclude()
export class TridionComponentSchemaLogicModel {
    /**
     * Schema folder.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Folder?: TridionFlattenedFieldsLogicModel;

    /**
     * Root element name.
     */
    @Expose()
    public RootElementName?: string;

    /**
     * Publication ID.
     */
    @Expose()
    public PublicationId?: string | null;

    /**
     * Schema publication.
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
     * Schema ID.
     */
    @Expose()
    public Id?: string;

    /**
     * Schema title.
     */
    @Expose()
    public Title?: string;

    /**
     * Extension data.
     */
    @Expose()
    public ExtensionData?: unknown;
}
