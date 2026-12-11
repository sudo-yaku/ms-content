import { Exclude, Expose, Type } from "class-transformer";

@Exclude()
export class IceDataEmbeddedValueLinkedComponentValueMetadataFieldsAltLogicModel {

    @Expose()
    public Name: string;

    @Expose()
    @Type(() => String)
    public Values: string[];
}
