import { Exclude, Expose, Type } from "class-transformer";
import { IceDataEmbeddedValueLinkedComponentValueLogicModel } from "./ice-data-embedded-value-linked-component-value.logic.model";
import { IceDataMetadataFieldsTypeKeywordValueLogicModel } from "./ice-data-metadata-fields-type-keyword-value.logic.model";

@Exclude()
export class IceDataMetadataFieldsTypeLogicModel {
    @Expose()
    @Type(() => IceDataMetadataFieldsTypeKeywordValueLogicModel)
    public KeywordValues: IceDataMetadataFieldsTypeKeywordValueLogicModel[];

    @Expose()
    public Name: string;

    @Expose()
    @Type(() => IceDataEmbeddedValueLinkedComponentValueLogicModel)
    public LinkedComponentValues: IceDataEmbeddedValueLinkedComponentValueLogicModel[];

    @Expose()
    @Type(() => String)
    public Values: string[];
}
