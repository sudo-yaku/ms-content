import { IceDataMetadataFieldsTypeLogicModel } from "./ice-data-metadata-fields-type.logic.model";

export class IceDataMetadataFieldsLogicModel implements Record<string, IceDataMetadataFieldsTypeLogicModel> {
    [key: string]: IceDataMetadataFieldsTypeLogicModel;
}
