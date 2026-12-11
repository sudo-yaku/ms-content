import { Exclude, Expose, Type } from "class-transformer";
import { TridionComponentTemplateMetadataFieldLogicModel } from "./tridion-component-template-metadata-field.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Tridion component template metadata fields.
 */
@Exclude()
export class TridionComponentTemplateMetadataFieldsLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Template name metadata.
     */
    @Expose()
    @Type(() => TridionComponentTemplateMetadataFieldLogicModel)
    public name?: TridionComponentTemplateMetadataFieldLogicModel;

    /**
     * Template schema metadata.
     */
    @Expose()
    @Type(() => TridionComponentTemplateMetadataFieldLogicModel)
    public schema?: TridionComponentTemplateMetadataFieldLogicModel;

    /**
     * Template attributes metadata.
     */
    @Expose()
    @Type(() => TridionComponentTemplateMetadataFieldLogicModel)
    public attributes?: TridionComponentTemplateMetadataFieldLogicModel;
}
