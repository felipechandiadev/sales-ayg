/**
 * Seed Execution Report Generator
 * 
 * Provides detailed statistics and validation after seed execution
 */

import { logWithTime, formatCurrency } from './utils';

interface PhaseResult {
  phaseName: string;
  timestamp: Date;
  entitiesCreated: {
    [key: string]: number;
  };
  totalRecords: number;
  duration: number; // in milliseconds
  status: 'success' | 'failed';
  error?: string;
}

interface SeedExecutionReport {
  executionId: string;
  startTime: Date;
  endTime: Date;
  totalDuration: number;
  phases: PhaseResult[];
  summaryStatistics: {
    totalEntitiesCreated: number;
    phasesCompleted: number;
    phasesFailed: number;
  };
}

export class ReportGenerator {
  private phases: PhaseResult[] = [];
  private executionId: string = `seed-${Date.now()}`;
  private startTime: Date = new Date();

  /**
   * Record phase completion
   */
  recordPhaseCompletion(
    phaseName: string,
    entitiesCreated: { [key: string]: number },
    durationMs: number,
  ): void {
    const totalRecords = Object.values(entitiesCreated).reduce((a, b) => a + b, 0);

    this.phases.push({
      phaseName,
      timestamp: new Date(),
      entitiesCreated,
      totalRecords,
      duration: durationMs,
      status: 'success',
    });

    logWithTime(`${phaseName} completed in ${(durationMs / 1000).toFixed(2)}s`);
  }

  /**
   * Record phase failure
   */
  recordPhaseFailure(phaseName: string, error: Error, durationMs: number): void {
    this.phases.push({
      phaseName,
      timestamp: new Date(),
      entitiesCreated: {},
      totalRecords: 0,
      duration: durationMs,
      status: 'failed',
      error: error.message,
    });

    console.error(`❌ ${phaseName} FAILED: ${error.message}`);
  }

  /**
   * Generate final report
   */
  generateReport(): SeedExecutionReport {
    const endTime = new Date();
    const totalDuration = endTime.getTime() - this.startTime.getTime();

    const phasesCompleted = this.phases.filter((p) => p.status === 'success').length;
    const phasesFailed = this.phases.filter((p) => p.status === 'failed').length;
    const totalEntitiesCreated = this.phases.reduce((sum, p) => sum + p.totalRecords, 0);

    return {
      executionId: this.executionId,
      startTime: this.startTime,
      endTime,
      totalDuration,
      phases: this.phases,
      summaryStatistics: {
        totalEntitiesCreated,
        phasesCompleted,
        phasesFailed,
      },
    };
  }

  /**
   * Print formatted report to console
   */
  printReport(report: SeedExecutionReport): void {
    console.log('\n');
    console.log('═'.repeat(80));
    console.log('                    📊 SEED EXECUTION REPORT');
    console.log('═'.repeat(80));
    console.log(`Execution ID: ${report.executionId}`);
    console.log(`Start Time:   ${report.startTime.toISOString()}`);
    console.log(`End Time:     ${report.endTime.toISOString()}`);
    console.log(`Total Duration: ${(report.totalDuration / 1000).toFixed(2)}s`);
    console.log('');

    // Summary
    console.log('📈 SUMMARY');
    console.log('─'.repeat(80));
    console.log(`Total Entities Created: ${report.summaryStatistics.totalEntitiesCreated}`);
    console.log(`Phases Completed: ${report.summaryStatistics.phasesCompleted}`);
    console.log(`Phases Failed: ${report.summaryStatistics.phasesFailed}`);
    console.log('');

    // Phase Details
    console.log('📋 PHASE DETAILS');
    console.log('─'.repeat(80));
    for (const phase of report.phases) {
      const status = phase.status === 'success' ? '✅' : '❌';
      console.log(
        `${status} ${phase.phaseName.padEnd(40)} [${(phase.duration / 1000).toFixed(2)}s]`,
      );

      if (Object.keys(phase.entitiesCreated).length > 0) {
        for (const [entity, count] of Object.entries(phase.entitiesCreated)) {
          console.log(`   └─ ${entity.padEnd(38)}: ${count} records`);
        }
      }

      if (phase.error) {
        console.log(`   └─ ERROR: ${phase.error}`);
      }
      console.log('');
    }

    // Footer
    console.log('═'.repeat(80));
    if (report.summaryStatistics.phasesFailed === 0) {
      console.log('✅ SEED EXECUTION COMPLETED SUCCESSFULLY');
    } else {
      console.log('⚠️  SEED EXECUTION COMPLETED WITH ERRORS');
    }
    console.log('═'.repeat(80));
    console.log('');
  }

  /**
   * Export report as JSON
   */
  exportJSON(report: SeedExecutionReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Export report as CSV
   */
  exportCSV(report: SeedExecutionReport): string {
    let csv = 'Phase,Status,Records Created,Duration (s)\n';

    for (const phase of report.phases) {
      const status = phase.status === 'success' ? 'SUCCESS' : 'FAILED';
      const duration = (phase.duration / 1000).toFixed(2);
      csv += `"${phase.phaseName}","${status}",${phase.totalRecords},${duration}\n`;
    }

    return csv;
  }
}

/**
 * Generate statistics summary for seed validation
 */
export function generateStatisticsSummary(
  phase1Data: any,
): {
  companiesCreated: number;
  adminsCreated: number;
  sellersCreated: number;
  customersCreated: number;
  productsCreated: number;
  unitsCreated: number;
  categoriesCreated: number;
} {
  return {
    companiesCreated: 1,
    adminsCreated: phase1Data.admins?.length || 0,
    sellersCreated: phase1Data.sellers?.length || 0,
    customersCreated: phase1Data.customers?.length || 0,
    productsCreated: phase1Data.products?.length || 0,
    unitsCreated: phase1Data.units?.length || 0,
    categoriesCreated: phase1Data.categories?.length || 0,
  };
}
