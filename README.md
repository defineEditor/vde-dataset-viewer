VDE Dataset Viewer

![VDE Dataset Viewer](./assets/datasetView.png)

## Description
The VDE Dataset Viewer is a tool designed to help users visualize and explore datasets.

Supported Formats:
* [Dataset-JSON v1.1](https://github.com/cdisc-org/DataExchange-DatasetJson)
* NDJSON representation of Dataset-JSON 1.1
* Compressed Dataset-JSON 1.1
* SAS: SAS7BDAT, XPORT v5, v8
* SPSS: SAV, ZSAV, POR
* Stata: DTA
* R: Rdata, RDS (data frames)


API Specification: [DataExchange-DatasetJson-API](https://github.com/cdisc-org/DataExchange-DatasetJson-API)

## Installation

### Download and Install
You can download installation packages or portable version for your operating system:

1. Visit the [official downloads page](https://defineeditor.com/vde-dataset-viewer/downloads) for the latest stable version
2. Or check the [GitHub Releases](https://github.com/defineEditor/vde-dataset-viewer/releases) page for all versions

### Installation Options
- **Windows**: Run the installer (vde-dataset-viewer.Setup.x.y.z.exe) or use the portable version (vde-dataset-viewer.x.y.z.exe)
- **Linux**: Use the AppImage file (make it executable with `chmod +x filename.AppImage`)
- **Mac**: MacOS executables are unsigned and can be shown as damaged. See MacOS [instruction](https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unknown-developer-mh40616/mac) for details.
- **From Source**: Follow the Development instructions below to build from source

For CDISC CORE validation, the CORE executable should be installed separately.
See [CDISC CORE](https://github.com/cdisc-org/cdisc-rules-engine) repository for details.

## Command Line Arguments
You can start the application with the following optional arguments:

- `path/to/file` — Open a dataset or file when the app starts.
- `--compare path1 path2` — Start a dataset comparison between two files.
- `--disable-gpu` — Disable hardware acceleration.
- `--user-data-dir path` — Override the application user-data directory.

## Features
* Reading large size datasets
* Dataset Compare
* Multiplatform: Windows, Linux, MacOS
* API access
* Converter between formats
* UI for [CDISC CORE](https://github.com/cdisc-org/cdisc-rules-engine)

## Development
To develop the VDE Dataset Viewer, follow these steps:
1. Clone the repository: `git clone https://github.com/defineEditor/vde-dataset-viewer.git`
2. Navigate to the project directory: `cd vde-dataset-viewer`
3. Install the dependencies: `npm install`
4. Start the development mode: `npm run start`

## License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
