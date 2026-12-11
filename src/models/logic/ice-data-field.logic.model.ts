import { Exclude, Expose, Type } from "class-transformer";
import { IceDataEmbeddedValueLinkedComponentValueLogicModel } from "./ice-data-embedded-value-linked-component-value.logic.model";
import { IceDataEmbeddedValuesLogicModel } from "./ice-data-embedded-values.logic.model";

@Exclude()
export class IceDataFieldLogicModel {
    @Expose()
    @Type(() => IceDataEmbeddedValuesLogicModel)
    public EmbeddedValues: IceDataEmbeddedValuesLogicModel[];

    @Expose()
    public Name: string;

    @Expose()
    @Type(() => String)
    public Values: string[];

    @Expose()
    @Type(() => IceDataEmbeddedValueLinkedComponentValueLogicModel)
    public LinkedComponentValues: IceDataEmbeddedValueLinkedComponentValueLogicModel[];
}
