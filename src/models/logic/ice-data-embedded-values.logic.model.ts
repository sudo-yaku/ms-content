import { Exclude, Expose, Type } from "class-transformer";
import { IceDataEmbeddedValueLogicModel } from "./ice-data-embedded-value.logic.model";

@Exclude()
export class IceDataEmbeddedValuesLogicModel {

    @Expose()
    @Type(() => IceDataEmbeddedValueLogicModel)
    public Key: IceDataEmbeddedValueLogicModel;

    @Expose()
    @Type(() => IceDataEmbeddedValueLogicModel)
    public Value: IceDataEmbeddedValueLogicModel;
}
