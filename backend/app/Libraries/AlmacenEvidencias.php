<?php

namespace App\Libraries;

use App\Exceptions\ReglaNegocioException;
use CodeIgniter\HTTP\Files\UploadedFile;

/**
 * Valida y guarda las evidencias fuera de la carpeta pública (writable/).
 * Solo se descargan a través de la API, que verifica los permisos.
 */
class AlmacenEvidencias
{
    /** Tipos MIME reales permitidos (detectados con finfo) y sus extensiones. */
    public const TIPOS = [
        'image/jpeg'      => ['jpg', 'jpeg'],
        'image/png'       => ['png'],
        'image/webp'      => ['webp'],
        'application/pdf' => ['pdf'],
    ];

    /** @var list<string> archivos guardados en esta solicitud (para revertir) */
    private array $guardados = [];

    public function maxKb(): int
    {
        return (int) env('EVIDENCIAS_MAX_KB', 5120);
    }

    public function maxArchivos(): int
    {
        return (int) env('EVIDENCIAS_MAX_ARCHIVOS', 5);
    }

    public function directorioBase(): string
    {
        $relativo = trim((string) env('EVIDENCIAS_DIR', 'uploads/evidencias'), '/\\');

        return rtrim(WRITEPATH, '/\\') . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $relativo);
    }

    /**
     * Obtiene los archivos enviados en el campo "evidencias" / "evidencias[]".
     *
     * @return list<UploadedFile>
     */
    public function desdeSolicitud(): array
    {
        $request  = service('request');
        $archivos = $request->getFileMultiple('evidencias') ?? [];

        if ($archivos === [] && ($uno = $request->getFile('evidencias')) !== null) {
            $archivos = [$uno];
        }

        return array_values(array_filter(
            $archivos,
            static fn ($f) => $f instanceof UploadedFile && $f->getError() !== UPLOAD_ERR_NO_FILE
        ));
    }

    /**
     * Valida número, tamaño, tipo real y extensión. Lanza excepción 422 con los errores.
     *
     * @param list<UploadedFile> $archivos
     */
    public function validar(array $archivos): void
    {
        $errores = [];

        if (count($archivos) > $this->maxArchivos()) {
            throw new ReglaNegocioException(
                'Se permiten como máximo ' . $this->maxArchivos() . ' archivos por envío.',
                422,
                ['evidencias' => 'Demasiados archivos.']
            );
        }

        foreach ($archivos as $i => $f) {
            $nombre = esc($f->getClientName());

            if (! $f->isValid()) {
                $errores["evidencias.{$i}"] = "{$nombre}: " . $f->getErrorString();

                continue;
            }

            if ((int) $f->getSize() > $this->maxKb() * 1024) {
                $errores["evidencias.{$i}"] = "{$nombre}: supera el tamaño máximo de " . round($this->maxKb() / 1024, 1) . ' MB.';

                continue;
            }

            $mime      = $f->getMimeType();
            $extension = strtolower($f->getClientExtension());

            if (! isset(self::TIPOS[$mime]) || ! in_array($extension, self::TIPOS[$mime], true)) {
                $errores["evidencias.{$i}"] = "{$nombre}: tipo de archivo no permitido. Use JPG, PNG, WEBP o PDF.";

                continue;
            }

            if (str_starts_with($mime, 'image/') && @getimagesize($f->getTempName()) === false) {
                $errores["evidencias.{$i}"] = "{$nombre}: la imagen está dañada o no es válida.";
            }
        }

        if ($errores !== []) {
            throw new ReglaNegocioException('Revise las evidencias adjuntas.', 422, $errores);
        }
    }

    /**
     * Mueve el archivo a writable/ con un nombre aleatorio y devuelve sus metadatos.
     *
     * @return array{nombre_original: string, archivo: string, mime: string, tamano: int}
     */
    public function guardar(UploadedFile $f): array
    {
        $mime      = $f->getMimeType();
        $extension = self::TIPOS[$mime][0];
        $subcarpeta = date('Y') . '/' . date('m');
        $destino    = $this->directorioBase() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $subcarpeta);

        if (! is_dir($destino)) {
            mkdir($destino, 0775, true);
        }

        $nombre = bin2hex(random_bytes(16)) . '.' . $extension;
        $tamano = (int) $f->getSize();
        $f->move($destino, $nombre);

        $relativo          = $subcarpeta . '/' . $nombre;
        $this->guardados[] = $relativo;

        $original = mb_substr(basename(str_replace('\\', '/', $f->getClientName())), 0, 255);

        return [
            'nombre_original' => $original !== '' ? $original : $nombre,
            'archivo'         => $relativo,
            'mime'            => $mime,
            'tamano'          => $tamano,
        ];
    }

    /**
     * Elimina los archivos guardados durante la solicitud (al revertir una transacción).
     */
    public function revertir(): void
    {
        foreach ($this->guardados as $relativo) {
            $ruta = $this->rutaAbsoluta($relativo);
            if ($ruta !== null && is_file($ruta)) {
                @unlink($ruta);
            }
        }
        $this->guardados = [];
    }

    /**
     * Ruta absoluta de un archivo almacenado; null si la ruta intenta salir de la carpeta.
     */
    public function rutaAbsoluta(string $relativo): ?string
    {
        if (! preg_match('#^\d{4}/\d{2}/[a-f0-9]{32}\.(jpg|png|webp|pdf)$#', $relativo)) {
            return null;
        }

        return $this->directorioBase() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativo);
    }
}
