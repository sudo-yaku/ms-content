import { Exclude, Expose, Type } from "class-transformer";
import { TridionComponentTemplateEmbeddedFieldLogicModel } from "./tridion-component-template-embedded-field.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * Tridion component template embedded value.
 */
@Exclude()
export class TridionComponentTemplateEmbeddedValueLogicModel extends TridionFlattenedFieldsLogicModel {
    /**
     * Embedded key field.
     */
    @Expose()
    @Type(() => TridionComponentTemplateEmbeddedFieldLogicModel)
    public key?: TridionComponentTemplateEmbeddedFieldLogicModel;

    /**
     * Embedded value field.
     */
    @Expose()
    @Type(() => TridionComponentTemplateEmbeddedFieldLogicModel)
    public value?: TridionComponentTemplateEmbeddedFieldLogicModel;
}
