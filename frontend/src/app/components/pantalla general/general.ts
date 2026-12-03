import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FutbolService } from '../../services/futbol.service';
import { LeagueSchedule, Participant, ScheduleMatch } from '../../models/futbol.model';

@Component({
  selector: 'app-general',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './general.html',
  styleUrl: './general.css'
})
export class GeneralComponent implements OnInit {
  private readonly futbolService = inject(FutbolService);

  readonly selectedDate = signal(this.getToday());
  readonly leagues = signal<LeagueSchedule[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  //Metodo para obtener fecha actual en formato Y-M-D
  private getToday(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  ngOnInit(): void {
    this.loadSchedule();
  }

  loadSchedule(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.futbolService.getLeagueSchedule(this.selectedDate())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => this.leagues.set(response.data ?? []),
        error: (error) => {
          console.error('Error al obtener el calendario:', error);
          this.errorMessage.set('No se pudo cargar el calendario de partidos.');
          this.leagues.set([]);
        }
      });
  }

  onDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedDate.set(input.value);
  }

  getOrderedParticipants(match: ScheduleMatch): Participant[] {
    return (match.participants ?? []).slice().sort((first, second) => {
      if (first.meta.location === second.meta.location) {
        return 0;
      }

      return first.meta.location === 'home' ? -1 : 1;
    });
  }

  getCurrentResult(match: ScheduleMatch): { home: number; away: number } | null {
    const currentScores = match.scores?.filter((score) => score.description === 'CURRENT') ?? [];
    const homeGoals = currentScores.find((score) => score.score?.participant === 'home')?.score?.goals;
    const awayGoals = currentScores.find((score) => score.score?.participant === 'away')?.score?.goals;

    if (homeGoals === null || homeGoals === undefined || awayGoals === null || awayGoals === undefined) {
      return null;
    }

    return { home: homeGoals, away: awayGoals };
  }
}