import { Exclude, Expose, Type } from "class-transformer";
import { IceDataFieldsLogicModel } from "./ice-data-fields.logic.model";
import { IceDataMetadataFieldsLogicModel } from "./ice-data-metadata-fields.logic.model";
import { IceDataSchemaLogicModel } from "./ice-data-schema.logic.model";

@Exclude()
export class IceDataComponentLogicModel {
    @Expose()
    @Type(() => IceDataSchemaLogicModel)
    public Schema: IceDataSchemaLogicModel;

    @Expose()
    @Type(() => IceDataFieldsLogicModel)
    public Fields: IceDataFieldsLogicModel;

    @Expose()
    @Type(() => IceDataMetadataFieldsLogicModel)
    public MetadataFields: IceDataMetadataFieldsLogicModel;
}
