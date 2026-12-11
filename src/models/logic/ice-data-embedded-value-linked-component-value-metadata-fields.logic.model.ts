import { Exclude, Expose, Type } from "class-transformer";
import { IceDataEmbeddedValueLinkedComponentValueMetadataFieldsAltLogicModel } from "./ice-data-embedded-value-linked-component-value-metadata-fields-alt.logic.model";

@Exclude()
export class IceDataEmbeddedValueLinkedComponentValueMetadataFieldsLogicModel {

    @Expose()
    @Type(() => IceDataEmbeddedValueLinkedComponentValueMetadataFieldsAltLogicModel)
    public alt?: IceDataEmbeddedValueLinkedComponentValueMetadataFieldsAltLogicModel;
}
