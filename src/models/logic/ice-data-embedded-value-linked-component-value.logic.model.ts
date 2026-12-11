import { Exclude, Expose, Type } from "class-transformer";
import { IceDataEmbeddedValueLinkedComponentValueMetadataFieldsLogicModel } from "./ice-data-embedded-value-linked-component-value-metadata-fields.logic.model";
import { IceDataEmbeddedValueLinkedComponentValueMultimediaLogicModel } from "./ice-data-embedded-value-linked-component-value-multimedia.logic.model";

@Exclude()
export class IceDataEmbeddedValueLinkedComponentValueLogicModel {
    @Expose()
    public Title: string;
    @Expose()
    public Id: string;
    @Expose()
    @Type(() => IceDataEmbeddedValueLinkedComponentValueMultimediaLogicModel)
    public Multimedia: IceDataEmbeddedValueLinkedComponentValueMultimediaLogicModel;

    @Expose()
    @Type(() => IceDataEmbeddedValueLinkedComponentValueMetadataFieldsLogicModel)
    public MetadataFields: IceDataEmbeddedValueLinkedComponentValueMetadataFieldsLogicModel;
}
