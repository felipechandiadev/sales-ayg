import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../../user/domain/user.entity";
import { CommissionPlan } from "./commission-plan.entity";

export enum CommissionType {
  SALES = "SALES",
  COLLECTION = "COLLECTION",
}

export interface CommissionHistoryEntry {
  date: string;
  oldCommissionType?: CommissionType;
  newCommissionType?: CommissionType;
  oldCommission: number;
  newCommission: number;
}

@Entity("sellers")
export class Seller {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @OneToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn()
  user!: User;

  @Column("enum", { enum: CommissionType, default: CommissionType.SALES })
  commissionType!: CommissionType;

  @Column("decimal", { precision: 5, scale: 2, default: 0 })
  commissionPercentage!: number;

  /** Plan escalonado asignado. Si lo tiene y el mes tiene meta, reemplaza al porcentaje plano. */
  @ManyToOne(() => CommissionPlan, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "commissionPlanId" })
  commissionPlan?: CommissionPlan | null;

  @Column({ type: "uuid", nullable: true })
  commissionPlanId?: string | null;

  /** @deprecated Historial anterior. La fuente de verdad es la tabla commission_changes (CommissionChange). */
  @Column("json", { nullable: true })
  commissionHistory?: CommissionHistoryEntry[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
